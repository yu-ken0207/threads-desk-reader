import { describe, it, expect, beforeAll } from 'vitest';
import { dom } from './helpers.js';

let createView;
beforeAll(async () => {
  const { window } = dom('');
  globalThis.document = window.document;
  globalThis.Node = window.Node;
  ({ createView } = await import('../src/content/view.js'));
});

const mail = extra => ({ id: 'M1', postId: 'M1', from: 'alice', handle: 'alice', time: 0, subject: 'Hi', preview: '', body: 'Hi', links: [], images: [], videos: 0, unread: false, ...extra });
const model = (m, thread = null, open = null) => ({
  theme: 'auto', locale: 'zh-TW', filter: 'all',
  folder: 'inbox', folders: ['inbox', 'following', 'activity', 'sent'].map(id => ({ id, label: id, unread: 0 })), mails: [m], selectedId: m.id,
  reading: { mail: m, thread, open }, unread: 0, skipped: 0, failed: false, scrollToSelected: false,
});
const handlers = { t: k => k, onFolder() {}, onSelect() {}, onNearBottom() {}, onToggleAttachment() {}, onOpenOriginal() {}, onCloseViewer() {}, onTheme() {}, onFilter() {} };

describe('reading pane', () => {
  it('a mail without attachments or replies shows no stray text', () => {
    const root = document.createElement('div');
    createView(root, handlers).render(model(mail()));
    expect(root.querySelector('.reader').textContent).not.toContain('null');
    expect(root.querySelector('.cards')).toBe(null);
  });
  it('lists attachments', () => {
    const root = document.createElement('div');
    createView(root, handlers).render(model(mail({ images: ['a.jpg'], videos: 1 }), { status: 'ok', replies: [] }));
    expect([...root.querySelectorAll('.card-name')].map(c => c.textContent)).toEqual(['image1.jpg', 'video1.mp4']);
  });
  it('shows only the open attachment', () => {
    const root = document.createElement('div');
    createView(root, handlers).render(model(mail({ images: ['a.jpg', 'b.jpg'] }), null, 'image2'));
    expect([...root.querySelectorAll('.preview-img')].map(i => i.getAttribute('src'))).toEqual(['b.jpg']);
    expect([...root.querySelectorAll('.card.on .card-name')].map(c => c.textContent)).toEqual(['image2.jpg']);
  });
});

describe('list', () => {
  it('shows no emoji; the reading pane keeps them', () => {
    const root = document.createElement('div');
    createView(root, handlers).render(model(mail({ subject: '好喝 ☕️', preview: '推薦 👍' , body: '好喝 ☕️\n推薦 👍' })));
    expect(root.querySelector('.row .subject').textContent).toBe('好喝');
    expect(root.querySelector('.row .preview').textContent).toBe('推薦');
    expect(root.querySelector('.reader .body').textContent).toContain('☕️');
  });
  it('a mail without a handle shows no address', () => {
    const root = document.createElement('div');
    createView(root, handlers).render(model(mail({ from: '行政部', handle: '', postId: null })));
    expect(root.querySelector('.r-from').textContent).toBe('行政部');
    expect(root.querySelector('.reader .avatar').textContent).toBe('行政');
  });
});

describe('web mail look', () => {
  it('an open mail takes the list\'s place, with a way back', () => {
    const root = document.createElement('div');
    let backs = 0;
    const view = createView(root, { ...handlers, onBack: () => { backs += 1; } });
    view.render({ ...model(mail()), look: 'web' });
    expect(root.querySelector('.app').className).toBe('app web reading');
    root.querySelector('.back').click();
    expect(backs).toBe(1);
    view.render({ ...model(mail()), look: 'web', reading: null, selectedId: null });
    expect(root.querySelector('.app').className).toBe('app web');
  });
  it('lists each folder once and shows no buttons that do nothing beside the mail', () => {
    const root = document.createElement('div');
    createView(root, handlers).render({ ...model(mail()), look: 'web' });
    expect([...root.querySelectorAll('.folder-name')].map(f => f.textContent)).toEqual(['inbox', 'following', 'activity', 'sent']);
    expect(root.querySelector('.group')).toBe(null);
  });
  it('the desktop look has no back button', () => {
    const root = document.createElement('div');
    createView(root, handlers).render(model(mail()));
    expect(root.querySelector('.app').className).toBe('app desk');
    expect(root.querySelector('.back')).toBe(null);
  });
});

describe('display choices', () => {
  it('pick the look and the colours, and mark the current ones', () => {
    const root = document.createElement('div');
    const picked = [];
    createView(root, { ...handlers, onLook: v => picked.push(['look', v]), onTheme: v => picked.push(['theme', v]) }).render({ ...model(mail()), look: 'web', theme: 'dark' });
    expect(root.querySelector('.settings').hidden).toBe(true);
    root.querySelector('.theme').click();
    expect(root.querySelector('.settings').hidden).toBe(false);
    expect([...root.querySelectorAll('.opt.on')].map(o => o.textContent)).toEqual(['look_web', 'theme_dark']);
    [...root.querySelectorAll('.opt')].find(o => o.textContent === 'look_desk').click();
    expect(root.querySelector('.settings').hidden).toBe(true);
    root.querySelector('.theme').click();
    [...root.querySelectorAll('.opt')].find(o => o.textContent === 'theme_light').click();
    expect(picked).toEqual([['look', 'desk'], ['theme', 'light']]);
  });
});

describe('not there yet', () => {
  it('search and new mail say so when used, in both looks', () => {
    for (const look of ['desk', 'web']) {
      const root = document.createElement('div');
      createView(root, handlers).render({ ...model(mail()), look });
      expect(root.querySelector('.toast').hidden).toBe(true);
      root.querySelector('.compose').click();
      expect(root.querySelector('.toast').hidden).toBe(false);
      expect(root.querySelector('.toast').textContent).toBe('notYetCompose');
      root.querySelector('.search input').dispatchEvent(new document.defaultView.FocusEvent('focus'));
      expect(root.querySelector('.toast').textContent).toBe('notYetSearch');
    }
  });
});

describe('going back with a reply half written', () => {
  it('asks first, and only "discard" goes back', () => {
    const root = document.createElement('div');
    const backs = [];
    const view = createView(root, { ...handlers, onBack: f => backs.push(f) });
    view.render({ ...model(mail()), look: 'web' });
    root.querySelector('.back').click();
    expect(backs).toEqual([false]);
    view.askDiscard();
    const ask = root.querySelector('.discard-ask');
    expect(ask.hidden).toBe(false);
    ask.querySelector('.keep').click();
    expect(ask.hidden).toBe(true);
    view.askDiscard();
    ask.querySelector('.c-cancel').click();
    expect(backs).toEqual([false, true]);
  });
});
