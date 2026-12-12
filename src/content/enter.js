// The way in, when the toolbar button turns the mail view on: the frame slides in and each post on
// screen shrinks into its row in the list. Only drawn (Web Animations): nothing waits for it, and
// with reduced motion asked for, or no animation support, the view simply shows.

const MOVE = 420; // ms one post takes to become its row, project-defined
const START = 100; // ms before the first post moves, project-defined
const STAGGER = 30; // ms between two posts setting off, project-defined
const MOST = 8; // posts that move at most; the rest of the list fades in, project-defined
const EASE = 'cubic-bezier(.2, .7, .2, 1)';

// Rows in the visible part of the list, each with the place of its post on the page (rectOf(id), a
// DOMRect or null). A post that is off screen or not found gets no move.
export function pairRows(rowEls, listBox, rectOf, viewHeight) {
  const pairs = [];
  for (const row of rowEls) {
    const to = row.getBoundingClientRect();
    if (to.height === 0 || !row.dataset.post) continue;
    if (to.top >= listBox.bottom) break;
    const from = rectOf(row.dataset.post);
    if (!from || from.width === 0 || from.bottom <= 0 || from.top >= viewHeight) continue;
    pairs.push({ row, from, to });
    if (pairs.length === MOST) break;
  }
  return pairs;
}

// Page places are in the window; the copies are placed in the view's own box (the same, in the extension).
const box = (r, base) => ({ left: `${r.left - base.left}px`, top: `${r.top - base.top}px`, width: `${r.width}px`, height: `${r.height}px` });

// parts: { app, top, fade: [elements that fade in], side: [elements that slide in from the left],
// list, reader, rows: [row elements] }. Returns false when it did not play.
export function playEnter(parts, rectOf) {
  const { app } = parts;
  const win = app.ownerDocument.defaultView;
  if (typeof app.animate !== 'function') return false;
  if (win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const run = (el, frames, delay, duration) => el && el.animate(frames, { duration, delay, easing: EASE, fill: 'backwards' });

  // The page shows through until the panes come in.
  run(app, [{ backgroundColor: 'transparent' }, { backgroundColor: win.getComputedStyle(app).backgroundColor }], 150, 300);
  run(parts.top, [{ transform: 'translateY(-100%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 0, 250);
  for (const el of parts.fade) run(el, [{ opacity: 0 }, { opacity: 1 }], 50, 250);
  for (const el of parts.side) run(el, [{ transform: 'translateX(-40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 50, 300);
  run(parts.list, [{ opacity: 0 }, { opacity: 1 }], 150, 300);
  run(parts.reader, [{ opacity: 0 }, { opacity: 1 }], 350, 250);

  const pairs = pairRows(parts.rows, parts.list.getBoundingClientRect(), rectOf, win.innerHeight);
  const moved = new Set(pairs.map(p => p.row));
  const base = app.getBoundingClientRect();
  pairs.forEach(({ row, from, to }, i) => {
    const delay = START + i * STAGGER;
    // A copy of the row inside a card-shaped box: the box shrinks around it, so the words stay sharp.
    const copy = row.cloneNode(true);
    copy.style.width = `${to.width}px`;
    const ghost = app.ownerDocument.createElement('div');
    ghost.className = 'ghost';
    ghost.append(copy);
    app.append(ghost);
    const anim = ghost.animate([
      { ...box(from, base), borderRadius: '12px', opacity: 0, offset: 0 },
      { opacity: 1, offset: 0.15 },
      { ...box(to, base), borderRadius: '0px', opacity: 1, offset: 0.85 },
      { ...box(to, base), borderRadius: '0px', opacity: 0, offset: 1 },
    ], { duration: MOVE, delay, easing: EASE, fill: 'both' });
    anim.finished.then(() => ghost.remove(), () => ghost.remove());
    run(row, [{ opacity: 0 }, { opacity: 1 }], delay + MOVE * 0.75, MOVE * 0.25);
  });
  for (const row of parts.rows) if (!moved.has(row)) run(row, [{ opacity: 0 }, { opacity: 1 }], 300, 200);
  return true;
}

// The way out: a short fade, then the host goes.
export function playLeave(host, done) {
  const win = host.ownerDocument.defaultView;
  const reduce = win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (typeof host.animate !== 'function' || reduce) {
    done();
    return;
  }
  host.style.pointerEvents = 'none';
  host.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out', fill: 'forwards' })
    .finished.then(done, done);
}
