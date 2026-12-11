// Every Threads page hook lives here and nowhere else (checked against saved pages).
export const SEL = {
  post: 'div[data-pressable-container="true"]',
  hidden: '[hidden]', // Threads keeps the previous route in the DOM under a hidden ancestor
  permalink: 'a[href*="/post/"]',
  time: 'time[datetime]',
  authorLink: 'a[href^="/@"]:not([href*="/post/"])',
  body: 'span[dir="auto"]',
  bodyRoot: 'div[lang]', // post text block; some posts have none
  bodyBadge: ':scope > div', // block inside a body span: a mention (has a link) or the "1/2" badge
  iconLabel: 'svg + span[dir="auto"]', // label next to an icon, e.g. a chip on a video
  translateLink: 'a[href^="/settings/translations"]', // sits in the row "original: … · see original"
  outLink: 'a[href^="https://l.threads.com/"]',
  button: '[role="button"]',
  nav: '[role="navigation"]',
  iconTitle: 'svg title', // an icon button's name, e.g. the like button
  // The reply box under the post on a single-post page (a rich text editor), checked 2026-12-11.
  editor: '[contenteditable="true"][role="textbox"]',
};

// The like button's name: not liked yet, or liked (pressing takes it back). Checked 2026-12-11.
export const LIKE_OFF = ['讚', 'Like'];
export const LIKE_ON = ['收回讚', 'Unlike'];
// The button that sends what is in a reply box. Under a post it reads 回覆 / Reply and shows only once
// something is typed (checked 2026-12-11); the post's own reply icon above the box has the same name.
export const SEND_LABELS = ['回覆', 'Reply', '發佈', 'Post'];

// Position badge that Threads adds to each post of a self-thread ("1/2", "2/2").
export const THREAD_COUNTER = /^\d+\s*\/\s*\d+$/;

export const POST_PATH = /^\/@([^/]+)\/post\/([^/?#]+)/;
