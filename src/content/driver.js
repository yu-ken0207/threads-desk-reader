// Moves the Threads page under the mail view: only scrolling, clicking Threads' own links
// and buttons, typing into Threads' own reply box, and going back. One action at a time; a new request
// replaces one still waiting, and the running one stops at its next wait.
import { cardById, permalinkOf, navLink, postIdFromPath, likeOf } from './parse.js';
import { folderHref, folderOfPath } from './folders.js';
import { SEL, SEND_LABELS } from './selectors.js';

const WAIT = 8000; // ms for a page change to show, project-defined
const CARD_WAIT = 3000; // ms for a card to come back after scrolling to it, project-defined
const SETTLE = 400; // ms for Threads to restore its scroll position after going back, project-defined
const LIKE_WAIT = 3000; // ms for the like button to change after pressing it, project-defined
const BOX_WAIT = 5000; // ms for the reply box to show on the post page, project-defined
const SENT_WAIT = 10000; // ms for the reply box to empty after sending, project-defined
const SEND_UP = 8;
const FOLLOWING = 4; // Node.DOCUMENT_POSITION_FOLLOWING (no Node global in tests) // levels above the reply box searched for its send button, project-defined

export class Superseded extends Error {}

// onLeave runs just before a folder link is clicked, while the page still shows the folder being left.
export function createDriver({ doc, win, me, onLeave = () => {} }) {
  let running = false;
  let next = null;
  let generation = 0;
  // Post pages this driver opened by clicking, one inside another (a reply's page from its post's
  // page): going back that many steps returns to the folder page. A page opened straight on a post
  // has nothing behind it in Threads: the navigation is used instead.
  let depth = 0;
  let clicked = null; // the card last clicked to open its post page

  const path = () => win.location.pathname;
  const sleep = ms => new Promise(r => win.setTimeout(r, ms));

  // Resolves with how long it took, or null after `limit` ms. Throws when a newer request came in,
  // unless gen is null (a wait that must finish, such as after a reply was sent).
  async function waitFor(ok, limit, gen) {
    const start = Date.now();
    for (;;) {
      if (gen !== null && gen !== generation) throw new Superseded();
      if (ok()) return Date.now() - start;
      if (Date.now() - start >= limit) return null;
      await sleep(100);
    }
  }

  async function toFolder(folder, gen) {
    if (postIdFromPath(path()) && depth > 0) {
      const steps = depth;
      depth = 0;
      win.history.go(-steps);
      await waitFor(() => !postIdFromPath(path()), WAIT, gen);
    }
    if (folderOfPath(path(), me()) === folder) return;
    const href = folderHref(folder, me());
    const link = href && navLink(doc, href);
    if (!link) throw new Error(`no-link:${folder}`);
    onLeave();
    link.click();
    if (await waitFor(() => folderOfPath(path(), me()) === folder, WAIT, gen) === null) throw new Error(`no-page:${folder}`);
  }

  // target: { postId, folder, pageY }. A card on the post page now (a reply) is opened from there;
  // otherwise from the folder page.
  async function openPost(target, gen) {
    if (postIdFromPath(path()) === target.postId) return;
    let card = postIdFromPath(path()) ? cardById(doc, target.postId) : null;
    if (!card) {
      await toFolder(target.folder, gen);
      card = cardById(doc, target.postId);
    }
    if (!card) {
      // Threads took the card off the page after it was scrolled past: scroll back to where it was.
      win.scrollTo(0, Math.max(0, target.pageY - win.innerHeight / 2));
      await waitFor(() => (card = cardById(doc, target.postId)) !== null, CARD_WAIT, gen);
    }
    const link = card && permalinkOf(card);
    if (!link) throw new Error('card-gone');
    clicked = card;
    link.click();
    depth += 1;
    if (await waitFor(() => postIdFromPath(path()) === target.postId, WAIT, gen) === null) throw new Error('no-post-page');
    // The address changes before the page does: wait for the post page's own card of the post.
    await waitFor(() => {
      const shown = cardById(doc, target.postId);
      return shown !== null && shown !== card;
    }, WAIT, gen);
  }

  // Presses the post's like button, on the page shown now if the post is there. Resolves with
  // whether the post is liked afterwards.
  async function like(target, on, gen) {
    if (!cardById(doc, target.postId)) await openPost(target, gen);
    const now = () => {
      const card = cardById(doc, target.postId);
      return card && likeOf(card);
    };
    const button = now();
    if (!button) throw new Error('no-like-button');
    if (button.liked === on) return on;
    button.button.click();
    if (await waitFor(() => now()?.liked === on, LIKE_WAIT, gen) === null) throw new Error('like-failed');
    return on;
  }

  const box = () => [...doc.querySelectorAll(SEL.editor)].find(e => !e.closest(SEL.hidden) && !e.closest('[role="dialog"]')) || null;
  const label = el => (el.innerText || el.textContent || '').trim();

  // The send button that belongs to this reply box: the nearest one after it. Never one before it
  // (the post's own reply icon, which opens another box) or in the side navigation (a new post).
  const name = el => label(el) || el.getAttribute('aria-label') || '';
  function sendButton(editor) {
    let n = editor.parentElement;
    for (let i = 0; n && i < SEND_UP; i += 1, n = n.parentElement) {
      const b = [...n.querySelectorAll(`${SEL.button}, button`)]
        .find(x => SEND_LABELS.includes(name(x)) && !x.closest(SEL.nav)
          && editor.compareDocumentPosition(x) & FOLLOWING);
      if (b) return b;
    }
    return null;
  }

  function clear(editor) {
    editor.focus();
    const range = doc.createRange();
    range.selectNodeContents(editor);
    const sel = win.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    doc.execCommand('delete', false);
  }

  // Types the text into the reply box under the post at the end of `chain` (the post, then maybe one
  // of its replies) and presses send. Resolves 'sent' when the box empties after sending. Throws
  // 'cannot-reply' when the page has no reply box (the author's settings do not allow it), and
  // 'unsure' when it was pressed but did not empty in time: it may have gone out, so never retry.
  async function reply(chain, text, gen) {
    for (const target of chain) await openPost(target, gen);
    let editor = null;
    if (await waitFor(() => (editor = box()) !== null, BOX_WAIT, gen) === null) throw new Error('cannot-reply');
    editor.focus();
    text.split('\n').forEach((line, i) => {
      if (i > 0) doc.execCommand('insertParagraph', false);
      if (line) doc.execCommand('insertText', false, line);
    });
    let send = null;
    const ready = () => label(editor) !== '' && (send = sendButton(editor)) !== null
      && send.getAttribute('aria-disabled') !== 'true' && !send.disabled;
    if (await waitFor(ready, CARD_WAIT, gen) === null) {
      const error = new Error(label(editor) === '' ? 'cannot-type' : 'no-send-button');
      clear(editor);
      throw error;
    }
    send.click();
    if (await waitFor(() => !editor.isConnected || label(editor) === '', SENT_WAIT, null) === null) throw new Error('unsure');
    return 'sent';
  }

  async function loadMore(folder, gen) {
    const wasAway = folderOfPath(path(), me()) !== folder;
    await toFolder(folder, gen);
    // Coming back, Threads puts its own scroll position back first: scroll after it did.
    if (wasAway) await waitFor(() => false, SETTLE, gen);
    const se = doc.scrollingElement || doc.documentElement;
    se.scrollTop = se.scrollHeight;
  }

  async function pump() {
    running = true;
    while (next) {
      const { run, resolve, reject } = next;
      next = null;
      const gen = generation;
      try {
        resolve(await run(gen));
      } catch (e) {
        reject(e);
      }
    }
    running = false;
  }

  function request(run) {
    generation += 1;
    if (next) next.reject(new Superseded());
    return new Promise((resolve, reject) => {
      next = { run, resolve, reject };
      if (!running) pump();
    });
  }

  return {
    toFolder: folder => request(gen => toFolder(folder, gen)),
    openPost: target => request(gen => openPost(target, gen)),
    loadMore: folder => request(gen => loadMore(folder, gen)),
    like: (target, on) => request(gen => like(target, on, gen)),
    reply: (chain, text) => request(gen => reply(chain, text, gen)),
    clickedCard: () => clicked,
  };
}
