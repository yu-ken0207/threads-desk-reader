// Whether a key press goes into a text box, where it is text and not a shortcut. The mail view's
// shadow root is closed: a listener outside it sees the host as the target, never the box inside,
// so the element focused inside the root is asked as well.
const isBox = el => Boolean(el) && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' || el.isContentEditable === true);

export function typingIn(e, root) {
  return isBox(e.composedPath()[0]) || isBox(root.activeElement);
}
