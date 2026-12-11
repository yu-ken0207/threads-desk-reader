// Tab title "收件匣 (12)" and an envelope icon. Threads sets both again on every page
// change, so they are watched and put back; turning off restores what Threads last wanted.
const ENVELOPE = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="2" y="6" width="28" height="20" rx="3" fill="#2563eb"/>'
  + '<path d="M4 9l12 9 12-9" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg>');

export function createTabLook(doc) {
  let title = null;
  let threadsTitle = doc.title;
  const threadsIcons = new Map(); // icon link -> the address Threads gave it
  const icons = () => [...doc.querySelectorAll('link[rel~="icon"]')];

  function apply() {
    if (title === null) return;
    if (doc.title !== title) {
      threadsTitle = doc.title;
      doc.title = title;
    }
    let mine = icons();
    if (mine.length === 0) {
      const link = doc.createElement('link');
      link.rel = 'icon';
      doc.head.appendChild(link);
      mine = [link];
    }
    for (const link of mine) {
      if (link.getAttribute('href') === ENVELOPE) continue;
      threadsIcons.set(link, link.getAttribute('href'));
      link.setAttribute('href', ENVELOPE);
    }
  }

  const observer = new MutationObserver(apply);

  return {
    set(text) {
      const first = title === null;
      title = text;
      apply();
      if (first) observer.observe(doc.head, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['href'] });
    },
    restore() {
      if (title === null) return;
      observer.disconnect();
      title = null;
      doc.title = threadsTitle;
      for (const [link, href] of threadsIcons) {
        if (href === null) link.remove();
        else link.setAttribute('href', href);
      }
      threadsIcons.clear();
    },
  };
}
