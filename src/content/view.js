// The mail view, drawn inside a shadow root so Threads' styles and ours never meet.
// Only draws: every decision comes from main.js through render(model). Two looks: 'desk' follows common
// desktop mail apps, 'web' common web mail (one list, a mail opens over it); no product's name, logo,
// colours or icons are used.
import { playEnter } from './enter.js';
import { listTime, fullTime, attachments, dateGroup, weekdayLong, senderName, plain } from './mail.js';

const NEAR_BOTTOM = 300; // px from the end of the list that asks for more mail, project-defined

function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : String(c));
  }
  return el;
}

// Own line icons (24 x 24, stroked).
const ICON = {
  clip: 'M16 7l-7 7a2 2 0 003 3l7-7a4 4 0 00-6-6l-7 7a6 6 0 008 8l6-6',
  auto: 'M12 3a9 9 0 110 18 9 9 0 010-18zm0 0v18',
  light: 'M12 8a4 4 0 100 8 4 4 0 000-8zm0-6v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  dark: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z',
  mail: 'M3 6h18v12H3zM3 6l9 7 9-7',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v5m8-5v5M8 14h2m4 0h2m-8 3h2',
  people: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zm-6 9a6 6 0 0112 0m2-9a3 3 0 100-6m1.5 15H21a5 5 0 00-4-5',
  apps: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
  sync: 'M20 11a8 8 0 00-14.5-4.5L4 8m0-4v4h4m-4 5a8 8 0 0014.5 4.5L20 16m0 4v-4h-4',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  search: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zm4.5-2l5 5',
  compose: 'M4 5h10M4 5v14h14v-8M4 5l8 6 3-2.2M20 4l-7 7-2 .5.5-2 7-7z',
  chevron: 'M6 9l6 6 6-6',
  up: 'M12 19V5m-6 6l6-6 6 6',
  reply: 'M10 8L4 13l6 5m-6-5h10a6 6 0 016 6',
  replyAll: 'M12 8l-5 5 5 5M7 8l-5 5 5 5m5-5h4a6 6 0 016 6',
  forward: 'M14 8l6 5-6 5m6-5H10a6 6 0 00-6 6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  image: 'M4 5h16v14H4zm0 11l5-5 4 4 2-2 5 5M15 9h.01',
  video: 'M4 6h12v12H4zm12 4l5-3v10l-5-3',
  flag: 'M5 21V4m0 0h12l-2.5 4.5L17 13H5',
  back: 'M20 12H5m6-6l-6 6 6 6',
};
const icon = (name, cls = 'icon') => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', cls);
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', ICON[name]);
  svg.append(p);
  return svg;
};

export function createView(root, {
  t, onFolder, onSelect, onNearBottom, onToggleAttachment, onOpenOriginal, onCloseViewer, onTheme, onFilter,
  onFlag, onReplyStart, onReplyText, onReplyCancel, onReplySend, onLook = () => {}, onBack = () => {},
}) {
  const folders = h('nav', { class: 'folders' });
  const listTabs = h('div', { class: 'list-tabs' });
  const rows = h('div', { class: 'rows' });
  const reader = h('article', { class: 'reader' });
  const statusLeft = h('span');
  // The button shows the current colours and opens the display choices: look and colours.
  const settings = h('div', { class: 'settings', hidden: true });
  const themeBtn = h('button', { class: 'theme', onclick: () => { settings.hidden = !settings.hidden; } });
  const deco = (name, title) => h('span', { class: 'deco', title: title || null }, icon(name));
  // The menu words, the left rail and most action buttons are there for the look only; reply and the
  // flag (Threads' like) work.
  const listSection = h('section', { class: 'list' }, listTabs, rows);
  // Search and new mail are not there yet: a click says so, instead of doing nothing.
  const toast = h('div', { class: 'toast', hidden: true, role: 'status' });
  let toastTimer = null;
  const notYet = key => {
    toast.textContent = t(key);
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2500);
  };
  const searchBox = h('input', { placeholder: t('search'), readonly: true, onfocus: e => { e.target.blur(); notYet('notYetSearch'); } });
  const app = h('div', { class: 'app' },
    h('header', { class: 'top' },
      h('span', { class: 'brand' }, icon('mail', 'icon brand-icon'), h('span', { class: 'brand-name' }, t('webBrand'))),
      deco('sync'), deco('undo'),
      h('label', { class: 'search' }, icon('search'), searchBox),
      h('span', { class: 'settings-wrap' }, themeBtn, settings)),
    h('div', { class: 'menu' }, ['menuFile', 'menuHome', 'menuSendReceive', 'menuFolder', 'menuView', 'menuHelp'].map(k => h('span', {}, t(k)))),
    h('div', { class: 'main' },
      h('div', { class: 'rail' }, ['mail', 'calendar', 'people', 'apps'].map((n, i) => h('span', { class: i === 0 ? 'rail-btn on' : 'rail-btn' }, icon(n)))),
      folders,
      listSection,
      reader),
    h('footer', { class: 'status' }, statusLeft,
      h('span', { class: 'status-right' }, h('span', {}, t('statusSynced')), h('span', {}, t('statusConnected')), h('span', {}, '100%'))));
  root.append(app, toast);
  // A click anywhere else closes the display choices.
  root.addEventListener('click', e => {
    if (!settings.hidden && !e.composedPath().some(n => n === settings || n === themeBtn)) settings.hidden = true;
  });

  function drawSettings(model) {
    const group = (label, current, values, pick, name) => h('div', { class: 'set-group' },
      h('div', { class: 'set-label' }, t(label)),
      values.map(v => h('button', { class: v === current ? 'opt on' : 'opt', onclick: () => { settings.hidden = true; pick(v); } }, t(name(v)))));
    settings.replaceChildren(
      group('lookLabel', model.look, ['desk', 'web'], onLook, v => `look_${v}`),
      group('themeLabel', model.theme, ['auto', 'light', 'dark'], onTheme, v => `theme_${v}`));
  }

  // Preview window for a video (video-viewer.js cuts the hole inside it).
  const vTitle = h('span', { class: 'v-title' });
  const vBody = h('div', { class: 'v-body' });
  const viewer = h('div', { class: 'viewer' }, h('div', { class: 'v-bar' }, vTitle, h('button', { class: 'v-close', onclick: onCloseViewer, title: t('close') }, '✕')), vBody);
  const shade = h('div', { class: 'shade', hidden: true, onclick: e => { if (e.target === shade) onCloseViewer(); } }, viewer);
  root.append(shade);
  const centred = (title, ...body) => {
    vTitle.textContent = title;
    vBody.replaceChildren(...body);
    viewer.className = 'viewer centred';
    viewer.removeAttribute('style');
    shade.hidden = false;
  };
  const frame = {
    loading: title => centred(title, h('div', { class: 'muted' }, t('loadingVideo'))),
    failed: title => centred(title, h('div', { class: 'no-preview' }, h('span', {}, t('cannotPreview')),
      h('button', { class: 'link-btn', onclick: onOpenOriginal }, t('openOriginal')))),
    place(r) {
      const bar = 34;
      viewer.className = 'viewer placed';
      vBody.replaceChildren();
      const top = Math.max(0, r.top - bar);
      viewer.style.cssText = `left:${r.left - 1}px;top:${top}px;width:${r.width + 2}px;height:${r.bottom - top + 1}px`;
      shade.hidden = false;
    },
    hide() {
      shade.hidden = true;
      vBody.replaceChildren();
    },
  };

  rows.addEventListener('scroll', () => {
    if (rows.scrollHeight - rows.scrollTop - rows.clientHeight < NEAR_BOTTOM) onNearBottom();
  }, { passive: true });

  // Going back with a reply half written asks first (inside the view: a browser dialog would name the site).
  const discardAsk = h('span', { class: 'discard-ask', hidden: true },
    h('span', {}, t('discardAsk')),
    h('button', { class: 'c-cancel', onclick: () => { discardAsk.hidden = true; onBack(true); } }, t('discard')),
    h('button', { class: 'c-send keep', onclick: () => { discardAsk.hidden = true; if (composeText) composeText.focus(); } }, t('keepWriting')));
  let readerKey = null;
  let readerMail = null;

  function folderButton(f, model) {
    return h('button', { class: f.id === model.folder ? 'folder on' : 'folder', onclick: () => onFolder(f.id) },
      h('span', { class: 'folder-name' }, f.label), f.unread ? h('span', { class: 'count' }, f.unread) : null);
  }

  const composeButton = () => h('button', { class: 'compose', onclick: () => notYet('notYetCompose') }, icon('compose'), t('toolNew'));

  // Favourites (inbox, sent) above the whole mailbox, as desktop mail apps do; web mail lists them once.
  function drawFolders(model) {
    const byId = id => model.folders.find(f => f.id === id);
    if (model.look === 'web') {
      folders.replaceChildren(composeButton(), ...model.folders.map(f => folderButton(f, model)));
      return;
    }
    folders.replaceChildren(
      composeButton(),
      h('div', { class: 'group' }, icon('chevron', 'icon caret'), t('favourites')),
      folderButton(byId('inbox'), model), folderButton(byId('sent'), model),
      h('div', { class: 'group' }, icon('chevron', 'icon caret'), t('mailbox')),
      ...model.folders.map(f => folderButton(f, model)));
  }

  const groupLabel = (g, locale) => (g.key === 'weekday' ? weekdayLong(g.weekday, locale) : t(`group_${g.key}`));

  function drawList(model) {
    listTabs.replaceChildren(
      ...['all', 'unread'].map(f => h('button', { class: model.filter === f ? 'tab on' : 'tab', onclick: () => onFilter(f) }, t(`filter_${f}`))),
      h('span', { class: 'sort' }, t('byDate'), icon('chevron'), icon('up')));
    if (model.mails.length === 0) {
      rows.replaceChildren(h('div', { class: 'empty' },
        h('div', {}, model.failed ? t('cannotRead') : t('empty')),
        model.failed ? h('div', { class: 'hint' }, t('cannotReadHint')) : null));
      return;
    }
    const out = [];
    let last = null;
    for (const m of model.mails) {
      const label = groupLabel(dateGroup(m.time), model.locale);
      if (label !== last) {
        out.push(h('div', { class: 'day' }, icon('chevron', 'icon caret'), label));
        last = label;
      }
      out.push(h('div', {
        class: ['row', m.unread ? 'unread' : '', m.id === model.selectedId ? 'selected' : ''].join(' ').trim(),
        'data-post': m.postId || null,
        onclick: () => onSelect(m.id),
      },
      h('div', { class: 'row-top' }, h('span', { class: 'from' }, plain(m.from)),
        m.liked ? icon('flag', 'icon row-flag') : null,
        m.images.length || m.videos ? icon('clip', 'icon clip') : null),
      h('div', { class: 'row-mid' }, h('span', { class: 'subject' }, plain(m.subject) || t('noSubject')),
        h('span', { class: 'time' }, listTime(m.time, model.locale))),
      plain(m.preview) ? h('div', { class: 'preview' }, plain(m.preview)) : null));
    }
    rows.replaceChildren(...out);
    const sel = rows.querySelector('.selected');
    if (sel && model.scrollToSelected) sel.scrollIntoView({ block: 'nearest' });
  }

  // Text with outbound addresses as links that open in a new tab.
  function bodyNodes(text, links) {
    const block = h('div', { class: 'body' }, text);
    if (links.length) block.append(h('div', { class: 'links' }, links.map(u => h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, u))));
    return block;
  }

  // The reply box keeps its element (and what is typed, the caret) while the reader is drawn again.
  let composeFor = null;
  let composeEl = null;
  let composeText = null;
  let composeSend = null;
  let composeNote = null;
  const NOTE = {
    sending: () => t('replySending'),
    sent: () => t('replySent'),
    error: c => t({ 'cannot-reply': 'replyNotAllowed', unsure: 'replyUnsure', superseded: 'replyStopped' }[c.error] || 'replyFailed'),
  };

  function composeBox(c) {
    if (composeFor !== c) {
      composeFor = c;
      composeText = h('textarea', { class: 'c-text', rows: 4, placeholder: t('replyPlaceholder') });
      // Back from the boss screen: what was typed is still there.
      composeText.value = c.text || '';
      composeText.addEventListener('input', () => {
        onReplyText(composeText.value);
        composeSend.disabled = !composeText.value.trim();
      });
      // Keys typed here are text: Threads underneath must not take them as its own shortcuts.
      for (const type of ['keydown', 'keyup', 'keypress']) composeText.addEventListener(type, e => e.stopPropagation());
      composeSend = h('button', { class: 'c-send', onclick: onReplySend }, t('send'));
      composeNote = h('span', { class: 'c-note' });
      composeEl = h('div', { class: 'compose-box' },
        h('div', { class: 'c-head' }, icon('reply'), t('replyTo', c.handle)),
        composeText,
        h('div', { class: 'c-bar' }, composeSend, h('button', { class: 'c-cancel', onclick: onReplyCancel }, t('discard')), composeNote));
      setTimeout(() => composeText.focus());
    }
    if (c.status === 'sent') composeText.value = '';
    composeText.disabled = c.status === 'sending' || c.status === 'sent';
    composeSend.disabled = composeText.disabled || !composeText.value.trim();
    composeNote.textContent = NOTE[c.status] ? NOTE[c.status](c) : '';
    composeNote.className = c.status === 'error' ? 'c-note error' : 'c-note';
    return composeEl;
  }

  function drawReplies(thread, locale, compose) {
    const body = thread.status === 'loading' ? h('div', { class: 'muted' }, t('loadingReplies'))
      : thread.status === 'failed' ? h('div', { class: 'muted' }, t('repliesFailed'))
        : thread.replies.length === 0 ? h('div', { class: 'muted' }, t('noReplies'))
          : thread.replies.map(p => h('div', { class: 'reply' },
            h('span', { class: 'avatar small' }, p.author.slice(0, 2).toUpperCase()),
            h('div', { class: 'reply-main' },
              h('div', { class: 'reply-top' }, h('span', { class: 'from' }, senderName(p.author)), h('span', { class: 'time' }, fullTime(p.time, locale)),
                h('button', { class: 'reply-btn', title: t('toolReply'), onclick: () => onReplyStart(p.id, p.author) }, icon('reply'))),
              h('div', { class: 'reply-body' }, p.text || ''),
              p.images.length || p.videos ? h('div', { class: 'muted' }, t('replyHasFiles', String(p.images.length + p.videos))) : null,
              compose && compose.to === p.id ? composeBox(compose) : null)));
    return h('section', { class: 'replies' },
      h('div', { class: 'replies-head' }, thread.status === 'ok' ? t('repliesTitle', String(thread.replies.length)) : t('repliesTitleBare')),
      body);
  }

  function drawReader(model) {
    const r = model.reading;
    const c = r && r.compose;
    const key = r ? JSON.stringify([r.mail.id, r.mail.body, r.mail.images, r.mail.videos, r.mail.liked, r.thread, r.open,
      c ? [c.to, c.status, c.error] : null, model.locale, model.look]) : null;
    if (key === readerKey) return;
    readerKey = key;
    if (!r) {
      reader.replaceChildren(h('div', { class: 'reader-empty' }, icon('mail', 'icon big'), h('div', {}, t('pickMail'))));
      return;
    }
    const m = r.mail;
    const files = attachments(m);
    const shown = files.find(f => f.kind === 'image' && f.key === r.open);
    const canAct = Boolean(m.postId);
    const actions = h('div', { class: 'r-actions' },
      canAct ? h('button', { class: 'act', title: t('toolReply'), onclick: () => onReplyStart(m.postId, m.handle) }, icon('reply')) : deco('reply', t('toolReply')),
      deco('replyAll', t('toolReplyAll')), deco('forward', t('toolForward')),
      canAct ? h('button', { class: m.liked ? 'act flag on' : 'act flag', title: t(m.liked ? 'flagClear' : 'flagSet'), onclick: onFlag }, icon('flag')) : null,
      deco('more', t('moreActions')));
    // Drawing again moves the reply box: keep typing where it was.
    const typing = composeText && root.activeElement === composeText;
    const caret = typing ? [composeText.selectionStart, composeText.selectionEnd] : null;
    reader.replaceChildren(...[
      model.look === 'web' ? h('div', { class: 'r-bar' }, h('button', { class: 'back', title: t('back'), onclick: () => onBack(false) }, icon('back')), discardAsk) : null,
      h('h1', { class: 'r-subject' }, m.subject || t('noSubject')),
      h('div', { class: 'r-meta' },
        h('span', { class: 'avatar' }, (m.handle || m.from).slice(0, 2).toUpperCase()),
        h('div', { class: 'r-who' },
          h('div', { class: 'r-from' }, m.from, m.handle ? h('span', { class: 'r-addr' }, ` <@${m.handle}>`) : null),
          h('div', { class: 'r-to' }, h('span', { class: 'r-label' }, t('toLabel')), t('toMe'))),
        h('div', { class: 'r-side' }, actions, h('div', { class: 'r-time' }, fullTime(m.time, model.locale)))),
      files.length ? h('div', { class: 'cards' }, files.map(f => h('button', {
        class: r.open === f.key ? 'card on' : 'card',
        onclick: () => onToggleAttachment(f.key),
      }, h('span', { class: `card-icon ${f.kind}` }, icon(f.kind)),
      h('span', { class: 'card-text' }, h('span', { class: 'card-name' }, f.name), h('span', { class: 'card-kind' }, t(`kind_${f.kind}`)))))) : null,
      shown ? h('img', { class: 'preview-img', src: shown.src, alt: shown.name }) : null,
      bodyNodes(m.body, m.links),
      c && c.to === m.postId ? composeBox(c) : null,
      r.thread ? drawReplies(r.thread, model.locale, c) : null,
    ].filter(Boolean));
    if (!c) composeFor = null;
    if (typing && composeText.isConnected) {
      composeText.focus();
      composeText.setSelectionRange(...caret);
    }
    if (m.id !== readerMail) {
      reader.scrollTop = 0;
      discardAsk.hidden = true;
    }
    readerMail = m.id;
  }

  // Where the lists were scrolled when the boss screen came up, put back when it goes.
  let bossShown = false;
  let scrolled = null;
  // Web mail hides the list while a mail is open: where it was scrolled comes back with it.
  let wasReading = false;
  let listScroll = 0;

  return {
    render(model) {
      const boss = Boolean(model.boss);
      if (boss && !bossShown) scrolled = { rows: rows.scrollTop, reader: reader.scrollTop };
      const look = model.look === 'web' ? 'web' : 'desk';
      const reading = look === 'web' && Boolean(model.reading);
      if (reading && !wasReading) listScroll = rows.scrollTop;
      app.className = ['app', look, reading ? 'reading' : ''].join(' ').trim();
      themeBtn.replaceChildren(icon(model.theme));
      themeBtn.title = t('displayChoices');
      model = { ...model, look };
      drawSettings(model);
      drawFolders(model);
      drawList(model);
      drawReader(model);
      const parts = [t('statusTotal', String(model.mails.length)), t('statusUnread', String(model.unread))];
      if (model.skipped) parts.push(t('statusSkipped', String(model.skipped)));
      statusLeft.textContent = parts.join('    ');
      if (!boss && bossShown && scrolled) {
        rows.scrollTop = scrolled.rows;
        reader.scrollTop = scrolled.reader;
      }
      if (!reading && wasReading) rows.scrollTop = listScroll;
      wasReading = reading;
      bossShown = boss;
    },
    frame,
    // Turned on from the toolbar: play the way in (rectOf(postId) gives a post's place on the page).
    enter(rectOf) {
      const top = app.querySelector('.top');
      return playEnter({
        app, top,
        fade: [app.querySelector('.menu'), app.querySelector('.status')],
        side: [app.querySelector('.rail'), folders],
        list: listSection, reader,
        rows: [...rows.querySelectorAll('.row')],
      }, rectOf);
    },
    askDiscard() {
      discardAsk.hidden = false;
    },
    nearEnd() {
      // A hidden list (web mail with a mail open) is not at its end.
      if (rows.getClientRects().length === 0) return false;
      return rows.scrollHeight - rows.scrollTop - rows.clientHeight < NEAR_BOTTOM;
    },
  };
}
