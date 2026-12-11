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
