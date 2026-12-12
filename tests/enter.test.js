// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { pairRows, playEnter, playLeave } from '../src/content/enter.js';

const rect = (top, height = 60, left = 0, width = 300) => ({ top, left, width, height, bottom: top + height, right: left + width });
const row = (post, r) => {
  const el = document.createElement('div');
  el.className = 'row';
  if (post) el.dataset.post = post;
  el.getBoundingClientRect = () => r;
  return el;
};

describe('pairRows', () => {
  it('pairs each row in sight with its post on screen', () => {
    const rows = [row('a', rect(100)), row('b', rect(160)), row('c', rect(220))];
    const posts = { a: rect(50, 300), b: rect(900, 300), c: rect(400, 200) };
    const pairs = pairRows(rows, rect(80, 600), id => posts[id] || null, 800);
    // b is below the window: no move for it.
    expect(pairs.map(p => p.row.dataset.post)).toEqual(['a', 'c']);
  });
  it('stops at the end of the list box and skips hidden rows or rows with no post', () => {
    const rows = [row(null, rect(100)), row('a', rect(0, 0)), row('b', rect(160)), row('c', rect(700))];
    const pairs = pairRows(rows, rect(80, 600), () => rect(50), 800);
    expect(pairs.map(p => p.row.dataset.post)).toEqual(['b']);
  });
  it('moves at most eight posts', () => {
    const rows = Array.from({ length: 12 }, (_, i) => row(`p${i}`, rect(100 + i * 10, 10)));
    expect(pairRows(rows, rect(0, 800), () => rect(50), 800)).toHaveLength(8);
  });
});

describe('playEnter and playLeave', () => {
  afterEach(() => {
    delete Element.prototype.animate;
    delete window.matchMedia;
    document.body.replaceChildren();
  });
  const parts = () => {
    const app = document.createElement('div');
    const list = document.createElement('section');
    list.getBoundingClientRect = () => rect(0, 800);
    const rows = [row('a', rect(100)), row('b', rect(160))];
    list.append(...rows);
    app.append(list);
    document.body.append(app);
    return { app, top: null, fade: [], side: [], list, reader: null, rows };
  };
  const fakeAnimate = () => {
    let finish;
    const finished = new Promise(r => { finish = r; });
    Element.prototype.animate = vi.fn(() => ({ finished }));
    return () => finish();
  };

  it('does nothing without animation support (the view just shows)', () => {
    expect(playEnter(parts(), () => rect(50))).toBe(false);
  });
  it('does nothing when reduced motion is asked for', () => {
    fakeAnimate();
    window.matchMedia = q => ({ matches: q.includes('reduce') });
    const p = parts();
    expect(playEnter(p, () => rect(50))).toBe(false);
    expect(p.app.querySelector('.ghost')).toBe(null);
  });
  it('sends one copy of each row from its post, and takes the copies away after', async () => {
    const finish = fakeAnimate();
    const p = parts();
    expect(playEnter(p, id => (id === 'a' ? rect(50, 300) : null))).toBe(true);
    const ghosts = p.app.querySelectorAll('.ghost');
    expect(ghosts).toHaveLength(1);
    expect(ghosts[0].querySelector('.row').dataset.post).toBe('a');
    finish();
    await Promise.resolve(); await Promise.resolve();
    expect(p.app.querySelector('.ghost')).toBe(null);
  });
  it('turning off: the host goes right away without animation support', () => {
    const host = document.createElement('div');
    document.body.append(host);
    playLeave(host, () => host.remove());
    expect(host.isConnected).toBe(false);
  });
});
