import { describe, it, expect } from 'vitest';
import { createDriver, Superseded } from '../src/content/driver.js';
import { dom, postCard, nav, replyBox } from './helpers.js';

// A tiny Threads: clicking a post link or a navigation link changes the address and the page. A post
// page shows the post, its reply R-<id>, and a reply box (unless `noBox`); the like button and the
// send button work.
function fakeThreads({ noBox = false } = {}) {
  const jsdom = dom(nav('me') + '<main></main>');
  const win = jsdom.window;
  const doc = win.document;
  const main = doc.querySelector('main');
  const sent = [];
  const show = path => {
    if (path.includes('/post/')) {
      const id = path.split('/post/')[1];
      main.innerHTML = postCard({ id, liked: false }) + (id.startsWith('R-') ? '' : postCard({ id: `R-${id}`, author: 'bob' })) + (noBox ? '' : replyBox());
    } else main.innerHTML = postCard({ id: 'A', liked: false }) + postCard({ id: 'B', liked: false });
  };
  // The rich text box as far as the driver uses it: typing at the end, a new line, deleting all.
  doc.execCommand = (cmd, _ui, value) => {
    const box = doc.activeElement;
    if (!box || box.getAttribute('contenteditable') !== 'true') return false;
    if (cmd === 'insertText') box.textContent += value;
    else if (cmd === 'insertParagraph') box.textContent += '\n';
    else if (cmd === 'delete') box.textContent = '';
    return true;
  };
  doc.addEventListener('click', e => {
    const button = e.target.closest('[role="button"]');
    const title = button && button.querySelector('svg title');
    if (title) title.textContent = title.textContent === '讚' ? '收回讚' : '讚';
    if (button && button.textContent.trim() === '回覆' && button.querySelector('svg')) win.opened = (win.opened || 0) + 1;
    else if (button && button.textContent.trim() === '回覆') {
      const box = doc.querySelector('[contenteditable="true"]');
      sent.push({ to: win.location.pathname, text: box.textContent });
      box.textContent = '';
    }
  });
  show('/');
  win.scrollTo = () => {};
  doc.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    const path = a.getAttribute('href');
    win.history.pushState({}, '', path);
    setTimeout(() => show(win.location.pathname), 20);
  });
  win.addEventListener('popstate', () => show(win.location.pathname));
  return { win, doc, sent };
}

describe('driver', () => {
  it('opens a post from the feed and comes back for another', async () => {
    const { win, doc } = fakeThreads();
    const d = createDriver({ doc, win, me: () => 'me' });
    await d.openPost({ postId: 'A', folder: 'inbox', pageY: 0 });
    expect(win.location.pathname).toBe('/@alice/post/A');
    await d.openPost({ postId: 'B', folder: 'inbox', pageY: 0 });
    expect(win.location.pathname).toBe('/@alice/post/B');
  });
  it('switches folders through the navigation links', async () => {
    const { win, doc } = fakeThreads();
    const d = createDriver({ doc, win, me: () => 'me' });
    await d.toFolder('activity');
    expect(win.location.pathname).toBe('/activity');
    await d.toFolder('sent');
    expect(win.location.pathname).toBe('/@me');
  });
  it('tells the page it is leaving a folder before clicking the next one', async () => {
    const { win, doc } = fakeThreads();
    const left = [];
    const d = createDriver({ doc, win, me: () => 'me', onLeave: () => left.push(win.location.pathname) });
    await d.toFolder('activity');
    await d.toFolder('activity');
    expect(left).toEqual(['/']);
  });
  it('a newer request replaces the one running', async () => {
    const { win, doc } = fakeThreads();
    const d = createDriver({ doc, win, me: () => 'me' });
    const first = d.openPost({ postId: 'A', folder: 'inbox', pageY: 0 });
    const second = d.openPost({ postId: 'B', folder: 'inbox', pageY: 0 });
    await expect(first).rejects.toBeInstanceOf(Superseded);
    await second;
    expect(win.location.pathname).toBe('/@alice/post/B');
  });
  it('a page opened straight on a post goes to the folder through the navigation, not back', async () => {
    const { win, doc } = fakeThreads();
    win.history.pushState({}, '', '/@alice/post/A');
    let backs = 0;
    win.history.back = () => { backs += 1; };
    const d = createDriver({ doc, win, me: () => 'me' });
    await d.toFolder('inbox');
    expect(backs).toBe(0);
    expect(win.location.pathname).toBe('/');
  });
  it('fails when the card is gone', async () => {
    const { win, doc } = fakeThreads();
    const d = createDriver({ doc, win, me: () => 'me' });
    await expect(d.openPost({ postId: 'ZZ', folder: 'inbox', pageY: 0 })).rejects.toThrow('card-gone');
  });
  it('presses the like button of a post on the folder page, and takes it back', async () => {
    const { win, doc } = fakeThreads();
    const d = createDriver({ doc, win, me: () => 'me' });
    expect(await d.like({ postId: 'B', folder: 'inbox', pageY: 0 }, true)).toBe(true);
    expect(doc.querySelectorAll('svg title')[1].textContent).toBe('收回讚');
    expect(win.location.pathname).toBe('/');
    expect(await d.like({ postId: 'B', folder: 'inbox', pageY: 0 }, false)).toBe(false);
    expect(doc.querySelectorAll('svg title')[1].textContent).toBe('讚');
  });
  it('replies to a post through the reply box on its page', async () => {
    const { win, doc, sent } = fakeThreads();
    const d = createDriver({ doc, win, me: () => 'me' });
    expect(await d.reply([{ postId: 'A', folder: 'inbox', pageY: 0 }], 'hi\nthere')).toBe('sent');
    expect(sent).toEqual([{ to: '/@alice/post/A', text: 'hi\nthere' }]);
    expect(win.opened).toBe(undefined); // the post's reply icon before the box is never pressed
  });
  it('replies to a reply from its post page and comes back to the folder in one go', async () => {
    const { win, doc, sent } = fakeThreads();
    const d = createDriver({ doc, win, me: () => 'me' });
    await d.reply([{ postId: 'A', folder: 'inbox', pageY: 0 }, { postId: 'R-A', folder: 'inbox', pageY: 0 }], 'yes');
    expect(sent).toEqual([{ to: '/@bob/post/R-A', text: 'yes' }]);
    await d.toFolder('inbox');
    expect(win.location.pathname).toBe('/');
  });
  it('says so when the page has no reply box, and types nothing', async () => {
    const { win, doc, sent } = fakeThreads({ noBox: true });
    const d = createDriver({ doc, win, me: () => 'me' });
    await expect(d.reply([{ postId: 'A', folder: 'inbox', pageY: 0 }], 'hi')).rejects.toThrow('cannot-reply');
    expect(sent).toEqual([]);
  }, 10000);
});
