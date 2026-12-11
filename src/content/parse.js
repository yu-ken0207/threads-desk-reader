// Reads Threads pages. Post card reading comes from Cuiyou; activity, navigation and thread reading
// were checked against pages saved on 2026-12-11.
import { SEL, POST_PATH, THREAD_COUNTER, LIKE_OFF, LIKE_ON } from './selectors.js';

const ORIGIN = 'https://www.threads.com';
const FOLLOWING = 4; // Node.DOCUMENT_POSITION_FOLLOWING (no Node global in tests)

export function postIdFromPath(pathname) {
  const m = POST_PATH.exec(pathname);
  return m ? m[2] : null;
}

const handleOf = a => a.getAttribute('href').slice(2).split('/')[0];

// Elements matching `sel` that belong to `card` itself, not to a card nested inside it.
const own = (card, sel) => [...card.querySelectorAll(sel)].filter(n => n.closest(SEL.post) === card);

// Cards of the current route only: the previous route stays in the DOM under a hidden ancestor.
export const topLevelCards = doc =>
  [...doc.querySelectorAll(SEL.post)].filter(el =>
    !el.closest(SEL.hidden) && (!el.parentElement || !el.parentElement.closest(SEL.post)));

// The card's own permalink and the post id in it; null when the card links to no post.
function permalink(card) {
  const links = own(card, SEL.permalink);
  const link = links.find(a => a.querySelector(SEL.time)) || links[0];
  if (!link) return null;
  const m = POST_PATH.exec(new URL(link.getAttribute('href'), ORIGIN).pathname);
  return m ? { link, id: m[2] } : null;
}

export function postIdOf(card) {
  const p = permalink(card);
  return p ? p.id : null;
}

export function permalinkOf(card) {
  const p = permalink(card);
  return p ? p.link : null;
}

// The post's videos, in page order. Any depth: on the single-post page the player sits in a
// pressable block of its own. Videos of the route Threads keeps hidden are left out.
export function videosOf(card) {
  return [...card.querySelectorAll('video')].filter(v => !v.closest(SEL.hidden));
}

// The card's like button, whether it is on, and the count Threads shows beside it ("1,071", "6.8萬").
// null when the card has none.
export function likeOf(card) {
  for (const title of own(card, SEL.iconTitle)) {
    const name = title.textContent;
    const liked = LIKE_ON.includes(name);
    if (!liked && !LIKE_OFF.includes(name)) continue;
    const button = title.closest(SEL.button);
    if (!button) continue;
    return { button, liked, count: button.textContent.replace(name, '').trim() };
  }
  return null;
}

export function cardById(doc, id) {
  return topLevelCards(doc).find(card => postIdOf(card) === id) || null;
}

// One body span's text without the self-thread badge (a link-free block that reads "1/2") and
// without buttons inside it (logged-out pages put a "Translate" button at the end of the text).
function spanText(span) {
  const copy = span.cloneNode(true);
  for (const b of copy.querySelectorAll(SEL.button)) b.remove();
  for (const d of copy.querySelectorAll(SEL.bodyBadge)) {
    if (!d.querySelector('a') && THREAD_COUNTER.test(d.textContent.trim())) d.remove();
  }
  return copy.textContent.trim();
}

// Post text. With a div[lang] block, only spans inside it count (reply hints sit above it). Nothing
// after the like button counts: on the post page the card goes on with "no replies yet" and the
// reply box's hint ("Reply to …"), checked 2026-12-11.
// The time link, buttons, icon labels and the translation row are never post text.
function bodyText(card) {
  const roots = own(card, SEL.bodyRoot);
  const rows = own(card, SEL.translateLink).map(a => a.parentElement);
  const actions = likeOf(card)?.button;
  return own(card, SEL.body)
    .filter(s => roots.length === 0 || roots.some(r => r.contains(s)))
    .filter(s => !actions || !(actions.compareDocumentPosition(s) & FOLLOWING))
    .filter(s => !s.closest('a') && !s.closest(SEL.button) && !s.querySelector(SEL.time)
      && !s.matches(SEL.iconLabel) && !rows.some(r => r.contains(s)))
    .map(spanText)
    .filter(Boolean)
    .join('\n');
}

const seconds = timeEl => {
  const ms = Date.parse(timeEl.getAttribute('datetime'));
  return Number.isNaN(ms) ? null : Math.floor(ms / 1000);
};

// One post card. null when the card is not a post; { error } when it is a post that cannot be read.
// Photos are the card's own <picture> images (the avatar and a video's poster are plain <img>);
// an outbound link preview's image is left out.
export function readPost(card) {
  const p = permalink(card);
  if (!p) return null;
  const { link, id } = p;
  const timeEl = link.querySelector(SEL.time);
  if (!timeEl) return { error: `missing-time:${id}` };
  const time = seconds(timeEl);
  if (time === null) return { error: `bad-time:${id}` };
  const authorEl = own(card, SEL.authorLink)[0];
  if (!authorEl) return { error: `missing-author:${id}` };
  // A link preview card repeats the address: each address counts once per post.
  const links = [...new Set(own(card, SEL.outLink).map(a => {
    const u = new URL(a.getAttribute('href'));
    return u.searchParams.get('u') || u.href;
  }))];
  return {
    id,
    url: new URL(link.getAttribute('href'), ORIGIN).href,
    author: handleOf(authorEl),
    time,
    text: bodyText(card),
    links,
    images: own(card, 'picture img')
      .filter(img => img.getAttribute('src') && !img.closest(SEL.outLink))
      .map(img => new URL(img.getAttribute('src'), ORIGIN).href),
    videos: own(card, 'video').length,
    liked: Boolean(likeOf(card)?.liked),
  };
}

// One item on the activity page: who, when, the "and 223 others" note next to the name, and the
// text blocks after it (a reply, the liked post, "followed you"). null for cards without a time
// (the suggested accounts beside the list).
export function readActivity(card) {
  const authorEl = own(card, SEL.authorLink)[0];
  const timeEl = own(card, SEL.time)[0];
  if (!authorEl || !timeEl) return null;
  const time = seconds(timeEl);
  if (time === null) return { error: 'bad-time' };
  const author = handleOf(authorEl);
  const outer = own(card, SEL.body).filter(s => !s.parentElement.closest(SEL.body) && !s.closest(SEL.button));
  const head = outer.filter(s => s.querySelector(SEL.authorLink) || s.querySelector(SEL.time));
  const others = head.map(s => {
    const copy = s.cloneNode(true);
    for (const n of copy.querySelectorAll(`${SEL.authorLink}, ${SEL.time}`)) n.remove();
    return copy.textContent.trim();
  }).filter(Boolean).join(' ');
  const blocks = outer.filter(s => !head.includes(s)).map(spanText).filter(Boolean);
  const p = permalink(card);
  return {
    id: p ? p.id : `${author}@${time}`,
    postId: p ? p.id : null,
    url: p ? new URL(p.link.getAttribute('href'), ORIGIN).href : null,
    author,
    others,
    time,
    blocks,
  };
}

// The signed-in user's handle, from the profile link in the side navigation.
export function myHandle(doc) {
  const a = [...doc.querySelectorAll(`${SEL.nav} a[href^="/@"]`)].find(x => !x.closest(SEL.hidden));
  return a ? handleOf(a) : null;
}

// A link in the side navigation by its exact address.
export function navLink(doc, href) {
  return [...doc.querySelectorAll(`${SEL.nav} a[href="${href}"]`)].find(x => !x.closest(SEL.hidden)) || null;
}

// A single-post page: the post itself and the replies under it. The post can come after the posts
// it replies to, so it is found by id. null until the post is on the page.
// stale: the folder page's card of this post. Right after the click the address already shows the post
// while the folder page is still drawn; its cards are not replies.
export function readThread(doc, id, stale = null) {
  const cards = topLevelCards(doc);
  const at = cards.findIndex(card => card !== stale && postIdOf(card) === id);
  const main = at < 0 ? null : readPost(cards[at]);
  if (!main || main.error) return null;
  return { main, replies: cards.slice(at + 1).map(readPost).filter(p => p && !p.error) };
}
