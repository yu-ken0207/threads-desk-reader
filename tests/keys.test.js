// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { typingIn } from '../src/content/keys.js';

// A closed shadow root like the mail view's, with a listener on the window as main.js has.
function setup() {
  const host = document.createElement('div');
  document.body.append(host);
  const root = host.attachShadow({ mode: 'closed' });
  const box = document.createElement('textarea');
  const button = document.createElement('button');
  root.append(box, button);
  const seen = [];
  const listener = e => seen.push({ first: e.composedPath()[0], typing: typingIn(e, root) });
  window.addEventListener('keydown', listener, true);
  const press = el => el.dispatchEvent(new KeyboardEvent('keydown', { key: '`', code: 'Backquote', bubbles: true, composed: true }));
  const done = () => { window.removeEventListener('keydown', listener, true); host.remove(); };
  return { host, box, button, seen, press, done };
}

describe('typingIn', () => {
  it('knows a key in the reply box is text, though the closed root hides the box', () => {
    const { host, box, seen, press, done } = setup();
    box.focus();
    press(box);
    expect(seen[0].first).toBe(host);
    expect(seen[0].typing).toBe(true);
    done();
  });
  it('a key on a button of the mail view is a shortcut', () => {
    const { button, seen, press, done } = setup();
    button.focus();
    press(button);
    expect(seen[0].typing).toBe(false);
    done();
  });
  it('a key in a text box of the page itself is text', () => {
    const { seen, done } = setup();
    const input = document.createElement('input');
    document.body.append(input);
    input.focus();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }));
    expect(seen[0].typing).toBe(true);
    input.remove();
    done();
  });
});
