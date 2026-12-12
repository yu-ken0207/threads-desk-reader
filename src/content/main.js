// Wires the mail view to the Threads page under it.
import {
  topLevelCards, readPost, readActivity, readThread, myHandle, postIdFromPath, cardById, videosOf,
} from './parse.js';
import { nextSlide } from './carousel.js';
import { FOLDERS, folderOfPath } from './folders.js';
import { postToMail, activityToMail, mergeMail, attachments } from './mail.js';
import { createMailbox } from './mailbox.js';
import { createDriver, Superseded } from './driver.js';
import { createTabLook } from './tab-look.js';
import { createView } from './view.js';
import { createVideoViewer } from './video-viewer.js';
import { bossMails } from './boss.js';
import { typingIn } from './keys.js';
import { playLeave } from './enter.js';

const SCAN_DELAY = 300; // ms after the last page change before reading it, project-defined
const NO_REPLY_WAIT = 2000; // ms with the post shown and no reply before saying "no replies", project-defined
const THREAD_WAIT = 5000; // ms on the post page without the post before giving up
const FOLDER_WAIT = 8000; // ms on a folder page with nothing readable before saying so
const MORE_GAP = 2500; // ms between two requests for more mail, project-defined
const MORE_CHECK = 1500; // ms between checks whether the list sits at its end, project-defined
const SENT_SHOWN = 3000; // ms the "sent" note stays before the reply box closes, project-defined
const RETURN_DELAY = 800; // ms after the replies show before going back to the folder page, project-defined

const t = (key, ...subs) => chrome.i18n.getMessage(key, subs) || key;
const alive = () => Boolean(globalThis.chrome && chrome.runtime && chrome.runtime.id);

function createController(root, host, onDead) {
  const mailbox = createMailbox(mergeMail);
  let me = null;
  const getMe = () => me || (me = myHandle(document));
  // Threads changes the address before it swaps the page, so for a moment the next folder's address
  // shows the cards of the folder just left. Those cards are not read into the next folder.
  let leftCards = new WeakSet();
  const markLeft = () => { leftCards = new WeakSet(topLevelCards(document)); };
  const driver = createDriver({ doc: document, win: window, me: getMe, onLeave: markLeft });
  const tab = createTabLook(document);
  const timers = new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!alive()) {
        onDead();
        return;
      }
      fn();
    }, ms);
    timers.add(id);
  };

  const state = {
    folder: folderOfPath(location.pathname, getMe()) || 'inbox',
    folderSince: Date.now(),
    selectedId: null,
    thread: null, // { id, status: 'loading' | 'ok' | 'failed', replies, mainSince }
    open: null, // the one attachment shown
    filter: 'all', // 'all' or 'unread'
    skipped: new Set(),
    moreAt: 0,
    scrollToSelected: false,
    flagging: false, // a like is being pressed on Threads
    // The reply being written: to the open post or one of its replies.
    // { to: postId, handle, text, status: 'editing' | 'sending' | 'sent' | 'error', error }
    compose: null,
    // Opened straight on a single post: that post becomes the first mail.
    startPost: postIdFromPath(location.pathname),
    // The boss key: dull work mails cover everything until it is pressed again.
    boss: false,
    bossId: 'boss0',
    bossRead: new Set(['boss0']),
  };

  const bossList = () => bossMails(t('lang'))
    .map(m => ({ ...m, unread: m.unread && !state.bossRead.has(m.id) }))
    .sort((a, b) => b.time - a.time);

  // Videos stop, not only go quiet: Threads may start one again under the cover, so any start is stopped too.
  const pauseVideos = () => document.querySelectorAll('video').forEach(v => v.pause());
  const onPlay = e => {
    if (state.boss && e.target instanceof HTMLVideoElement) e.target.pause();
  };
  document.addEventListener('play', onPlay, true);

  function toggleBoss() {
    state.boss = !state.boss;
    if (state.boss) {
      closeAttachment();
      pauseVideos();
    }
    render();
  }

  // The list as shown: newest first, as mail apps sort (Threads' own feed order is not by time), and
  // with "unread" keeping the open mail until another one is picked.
  const shownList = () => mailbox.list(state.folder)
    .filter(m => state.filter === 'all' || !mailbox.isRead(m.id) || m.id === state.selectedId)
    .sort((a, b) => b.time - a.time);

  const selected = () => (state.selectedId ? mailbox.get(state.folder, state.selectedId) : null);
  const ignore = e => {
    if (!(e instanceof Superseded)) console.debug('desk-reader:', e.message);
  };

  function toFolder(folder) {
    state.compose = null;
    state.folder = folder;
    state.folderSince = Date.now();
    state.selectedId = null;
    state.thread = null;
    closeAttachment();
    driver.toFolder(folder).catch(ignore);
    later(render, FOLDER_WAIT + 100);
    render();
  }

  // Web mail: from an open mail back to the list it came from. A reply half written is only dropped
  // once the view has asked (force).
  function back(force = false) {
    if (state.boss) {
      state.bossId = null;
      render();
      return;
    }
    if (sending() || !state.selectedId) return;
    if (!force && state.compose && state.compose.status === 'editing' && (state.compose.text || '').trim()) {
      view.askDiscard();
      return;
    }
    toFolder(state.folder);
  }

  function closeAttachment() {
    state.open = null;
    viewer.close();
  }

  const sending = () => state.compose && state.compose.status === 'sending';

  function select(id) {
    if (sending()) return;
    const mail = mailbox.get(state.folder, id);
    if (!mail) return;
    state.compose = null;
    mailbox.markRead(id);
    state.selectedId = id;
    closeAttachment();
    state.thread = mail.postId ? { id: mail.postId, status: 'loading', replies: [], mainSince: null } : null;
    if (mail.postId) {
      const thread = state.thread;
      driver.openPost(mail).then(() => {
        later(() => {
          if (state.thread === thread && thread.status === 'loading' && thread.mainSince === null) {
            thread.status = 'failed';
            render();
          }
        }, THREAD_WAIT);
        scan();
      }, e => {
        ignore(e);
        if (!(e instanceof Superseded) && state.thread === thread) {
          thread.status = 'failed';
          render();
        }
      });
    }
    render();
  }

  // A post with a video stays open while it is selected: its video plays only on the post page, and
  // Threads may draw the folder page again without that post, so it could not be opened again.
  function holdsVideoPost() {
    const mail = selected();
    return Boolean(mail && mail.postId && postIdFromPath(location.pathname) === mail.postId
      && attachments(mail).some(f => f.kind === 'video'));
  }

  function more() {
    if (state.boss || holdsVideoPost() || sending() || state.flagging) return;
    if (Date.now() - state.moreAt < MORE_GAP) return;
    if (state.open && state.open.startsWith('video')) return;
    if (state.thread && state.thread.status === 'loading' && postIdFromPath(location.pathname)) return;
    state.moreAt = Date.now();
    driver.loadMore(state.folder).catch(ignore);
  }

  const view = createView(root, {
    t,
    onFolder(folder) {
      if (sending() || state.boss) return;
      toFolder(folder);
    },
    onBack: back,
    onSelect(id) {
      if (!state.boss) {
        select(id);
        return;
      }
      state.bossId = id;
      state.bossRead.add(id);
      render();
    },
    onNearBottom: more,
    // One attachment at a time: opening one closes the other, opening it again closes it.
    onToggleAttachment(key) {
      if (sending()) return;
      const mail = selected();
      const file = mail && attachments(mail).find(f => f.key === key);
      if (!file || state.open === key) {
        closeAttachment();
      } else {
        closeAttachment();
        state.open = key;
        if (file.kind === 'video') {
          const n = Number(key.slice('video'.length)) - 1;
          // The video plays on the post page: go there again if the view already came back.
          let nudged = 0;
          if (postIdFromPath(location.pathname) !== mail.postId) driver.openPost(mail).catch(ignore);
          viewer.show(file.name, () => {
            if (postIdFromPath(location.pathname) !== mail.postId) return null;
            const card = cardById(document, mail.postId);
            if (!card) return null;
            const videos = videosOf(card);
            const video = videos[Math.min(n, videos.length - 1)];
            const r = video && video.getBoundingClientRect();
            if (r && r.width > 0 && r.height > 0) return video;
            // A carousel mounts a video only near its own slide, and a video off its slide has no size:
            // bring it into view, else move the carousel one slide at a time until the video shows.
            nudged += 1;
            if (video) video.scrollIntoView({ block: 'center', inline: 'center' });
            else if (nudged === 1) card.scrollIntoView({ block: 'center' });
            if (nudged % 4 === 0) nextSlide(card);
            return null;
          });
        }
      }
      render();
    },
    // The flag is Threads' like: shown at once, put back if Threads did not take it.
    onFlag() {
      const mail = selected();
      if (!mail || !mail.postId || state.flagging || sending()) return;
      const on = !mail.liked;
      const set = liked => mailbox.add(mail.folder, [{ ...mailbox.get(mail.folder, mail.id), liked }]);
      set(on);
      state.flagging = true;
      render();
      driver.like(mail, on).then(() => {
        state.flagging = false;
        render();
      }, e => {
        ignore(e);
        state.flagging = false;
        set(!on);
        render();
      });
    },
    onReplyStart(to, handle) {
      if (sending()) return;
      state.compose = { to, handle, text: '', status: 'editing', error: null };
      render();
    },
    onReplyText(text) {
      if (state.compose && state.compose.status !== 'sending') {
        state.compose.text = text;
        if (state.compose.status !== 'editing') {
          state.compose.status = 'editing';
          render();
        }
      }
    },
    onReplyCancel() {
      if (sending()) return;
      state.compose = null;
      render();
    },
    // Sent only on this button, never again by itself: a reply that may have gone out is not retried.
    onReplySend() {
      const mail = selected();
      const c = state.compose;
      if (!mail || !c || c.status === 'sending' || !c.text.trim()) return;
      closeAttachment();
      c.status = 'sending';
      c.error = null;
      const chain = [mail];
      if (c.to !== mail.postId) chain.push({ postId: c.to, folder: mail.folder, pageY: mail.pageY });
      render();
      driver.reply(chain, c.text.trim()).then(() => {
        c.status = 'sent';
        c.text = '';
        render();
        later(() => {
          if (state.compose === c) state.compose = null;
          scan();
          if (!holdsVideoPost() && !sending()) driver.toFolder(state.folder).catch(ignore);
        }, SENT_SHOWN);
      }, e => {
        ignore(e);
        c.status = 'error';
        c.error = e instanceof Superseded ? 'superseded' : e.message;
        render();
      });
    },
    onFilter(filter) {
      if (state.boss) return;
      state.filter = filter;
      render();
    },
    onTheme(theme) {
      chrome.storage.local.set({ theme });
    },
    onLook(look) {
      chrome.storage.local.set({ look });
    },
    onCloseViewer() {
      closeAttachment();
      render();
    },
    onOpenOriginal() {
      if (sending()) return;
      const mail = selected();
      const off = () => chrome.storage.local.set({ enabled: false });
      if (mail && mail.postId && postIdFromPath(location.pathname) !== mail.postId) driver.openPost(mail).then(off, off);
      else off();
    },
  });

  const viewer = createVideoViewer({ win: window, host, frame: view.frame });

  function readFolder(folder) {
    const mails = [];
    for (const card of topLevelCards(document)) {
      if (leftCards.has(card)) continue;
      const y = card.getBoundingClientRect().top + scrollY;
      if (folder === 'activity') {
        const item = readActivity(card);
        if (!item) continue;
        if (item.error) state.skipped.add(item.error);
        else mails.push(activityToMail(item, folder, y));
        continue;
      }
      const post = readPost(card);
      if (!post) continue;
      if (post.error) state.skipped.add(post.error);
      else if (folder !== 'sent' || post.author === getMe()) mails.push(postToMail(post, folder, y));
    }
    mailbox.add(folder, mails);
  }

  function readOpenThread(id) {
    const found = readThread(document, id, driver.clickedCard());
    if (!found) return;
    if (state.startPost === id) {
      state.startPost = null;
      mailbox.add('inbox', [postToMail(found.main, 'inbox', 0)]);
      if (state.folder === 'inbox' && !state.selectedId) {
        mailbox.markRead(id);
        state.selectedId = id;
        state.thread = { id, status: 'loading', replies: [], mainSince: null };
      }
    }
    const thread = state.thread;
    if (!thread || thread.id !== id) return;
    // The post page can show more (full text, photos) than the list did; mergeMail keeps the most.
    const mail = selected();
    if (mail && mail.postId === id) mailbox.add(mail.folder, [postToMail(found.main, mail.folder, mail.pageY)]);
    thread.replies = found.replies;
    if (thread.mainSince === null) thread.mainSince = Date.now();
    if (found.replies.length > 0 || Date.now() - thread.mainSince >= NO_REPLY_WAIT) {
      thread.status = 'ok';
      // Read, so leave the post page: the address stays on the folder and a reload shows the inbox.
      // Replies that come in meanwhile are read once more first.
      if (!thread.leaving) {
        thread.leaving = true;
        later(() => {
          if (state.thread !== thread || state.open || sending() || state.flagging || postIdFromPath(location.pathname) !== id) return;
          const again = readThread(document, id, driver.clickedCard());
          if (again && again.replies.length > thread.replies.length) thread.replies = again.replies;
          render();
          if (holdsVideoPost()) return;
          driver.toFolder(state.folder).catch(ignore);
        }, RETURN_DELAY);
      }
    } else {
      later(scan, NO_REPLY_WAIT + 100);
    }
  }

  function scan() {
    const folder = folderOfPath(location.pathname, getMe());
    if (folder) readFolder(folder);
    const id = postIdFromPath(location.pathname);
    if (id) readOpenThread(id);
    render();
  }

  function renderBoss() {
    const mails = bossList();
    const unread = mails.filter(m => m.unread).length;
    const mail = mails.find(m => m.id === state.bossId);
    view.render({
      boss: true,
      theme: host.dataset.theme || 'auto',
      look: host.dataset.look || 'desk',
      locale: chrome.i18n.getUILanguage(),
      filter: 'all',
      folder: 'inbox',
      folders: FOLDERS.map(id => ({ id, label: t(`folder_${id}`), unread: id === 'inbox' ? unread : 0 })),
      mails,
      selectedId: state.bossId,
      reading: mail ? { mail, thread: null, open: null, compose: null } : null,
      unread,
      skipped: 0,
      failed: false,
      scrollToSelected: state.scrollToSelected,
    });
    state.scrollToSelected = false;
    tab.set(unread ? t('tabTitleUnread', String(unread)) : t('tabTitle'));
  }

  function render() {
    if (state.boss) {
      renderBoss();
      return;
    }
    const all = mailbox.list(state.folder);
    const mails = shownList().map(m => ({ ...m, unread: !mailbox.isRead(m.id) }));
    const mail = selected();
    const onFolderPage = folderOfPath(location.pathname, getMe()) === state.folder;
    view.render({
      boss: false,
      theme: host.dataset.theme || 'auto',
      look: host.dataset.look || 'desk',
      locale: chrome.i18n.getUILanguage(),
      filter: state.filter,
      folder: state.folder,
      folders: FOLDERS.map(id => ({ id, label: t(`folder_${id}`), unread: id === 'inbox' ? mailbox.unread('inbox') : 0 })),
      mails,
      selectedId: state.selectedId,
      reading: mail ? { mail, thread: state.thread, open: state.open, compose: state.compose } : null,
      unread: mailbox.unread(state.folder),
      skipped: state.skipped.size,
      failed: all.length === 0 && onFolderPage && Date.now() - state.folderSince >= FOLDER_WAIT,
      scrollToSelected: state.scrollToSelected,
    });
    state.scrollToSelected = false;
    const n = mailbox.unread('inbox');
    tab.set(n ? t('tabTitleUnread', String(n)) : t('tabTitle'));
  }

  // Up/down or j/k move through the list; ` (the key under Esc) is the boss key.
  function onKey(e) {
    // Typing a reply: the keys are text, not list moves.
    if (typingIn(e, root)) return;
    // By the key's place, not its letter: with a Chinese input method on it may not type `.
    if (e.code === 'Backquote' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      toggleBoss();
      return;
    }
    const web = host.dataset.look === 'web';
    if (e.key === 'Escape' && web && !state.open && (state.boss ? state.bossId : state.selectedId)
      && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      e.stopPropagation();
      back();
      return;
    }
    if (state.boss) {
      const step = { ArrowDown: 1, j: 1, ArrowUp: -1, k: -1 }[e.key];
      if (!step || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      const list = bossList();
      const at = list.findIndex(m => m.id === state.bossId);
      state.bossId = list[Math.min(list.length - 1, Math.max(0, at + step))].id;
      state.bossRead.add(state.bossId);
      state.scrollToSelected = true;
      render();
      return;
    }
    if (e.key === 'Escape' && state.open) {
      e.preventDefault();
      e.stopPropagation();
      closeAttachment();
      render();
      return;
    }
    const step = { ArrowDown: 1, j: 1, ArrowUp: -1, k: -1 }[e.key];
    if (!step || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    e.stopPropagation();
    const list = shownList();
    if (list.length === 0) return;
    const at = list.findIndex(m => m.id === state.selectedId);
    const to = at < 0 ? 0 : Math.min(list.length - 1, Math.max(0, at + step));
    state.scrollToSelected = true;
    select(list[to].id);
  }
  addEventListener('keydown', onKey, true);

  let pending = null;
  const observer = new MutationObserver(() => {
    // After the extension is reloaded or removed, this old script keeps running in open tabs and
    // every chrome.* call would throw: take the mail view away instead.
    if (!alive()) {
      onDead();
      return;
    }
    clearTimeout(pending);
    pending = setTimeout(scan, SCAN_DELAY);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  later(render, FOLDER_WAIT + 100);
  // While the list sits at its end (or is too short to scroll), keep asking for more: one scroll
  // of Threads does not always bring a new batch.
  const moreTimer = setInterval(() => {
    if (!alive()) {
      onDead();
      return;
    }
    if (mailbox.list(state.folder).length > 0 && view.nearEnd()) more();
  }, MORE_CHECK);
  scan();

  return {
    refresh: render,
    // Posts on the page become the rows of the list.
    enter() {
      view.enter(id => {
        const card = id ? cardById(document, id) : null;
        return card ? card.getBoundingClientRect() : null;
      });
    },
    stop() {
      observer.disconnect();
      clearTimeout(pending);
      for (const id of timers) clearTimeout(id);
      removeEventListener('keydown', onKey, true);
      document.removeEventListener('play', onPlay, true);
      clearInterval(moreTimer);
      viewer.close();
      tab.restore();
    },
  };
}

async function mount(theme, look, animate = false) {
  const host = document.createElement('div');
  host.dataset.theme = theme;
  host.dataset.look = look;
  host.style.cssText = 'position:fixed;inset:0;z-index:2147483647';
  const root = host.attachShadow({ mode: 'closed' });
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = chrome.runtime.getURL('src/content/view.css');
  const loaded = new Promise(resolve => {
    css.onload = resolve;
    css.onerror = resolve;
  });
  root.append(css);
  document.documentElement.append(host);
  await loaded;
  let ctl = null;
  const unmount = () => {
    if (ctl) ctl.stop();
    ctl = null;
    host.remove();
  };
  ctl = createController(root, host, unmount);
  if (animate) ctl.enter();
  return {
    unmount,
    // Turned off: the view fades, then goes.
    leave() {
      if (ctl) ctl.stop();
      ctl = null;
      playLeave(host, () => host.remove());
    },
    setTheme(value) {
      host.dataset.theme = value;
      if (ctl) ctl.refresh();
    },
    setLook(value) {
      host.dataset.look = value;
      if (ctl) ctl.refresh();
    },
  };
}

export async function start(cover) {
  if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
  const { enabled = true, theme = 'auto', look = 'desk' } = await chrome.storage.local.get(['enabled', 'theme', 'look']);
  let app = enabled ? await mount(theme, look) : null;
  cover.remove();
  // The toolbar button and "open in the original page" switch it.
  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area !== 'local' || !alive()) return;
    // Light, dark or following the system, the same in every Threads tab.
    if (changes.theme && app) app.setTheme(changes.theme.newValue || 'auto');
    // Desk mail app or web mail, the same in every Threads tab.
    if (changes.look && app) app.setLook(changes.look.newValue || 'desk');
    if (!changes.enabled) return;
    const on = changes.enabled.newValue !== false;
    if (!on && app) {
      app.leave();
      app = null;
    } else if (on && !app) {
      const { theme: now = 'auto', look: nowLook = 'desk' } = await chrome.storage.local.get(['theme', 'look']);
      // The way in plays only in the tab in front, where the button was pressed.
      app = await mount(now, nowLook, document.visibilityState === 'visible');
    }
  });
}
