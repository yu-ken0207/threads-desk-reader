import { JSDOM } from 'jsdom';

export const dom = (html, url = 'https://www.threads.com/') => new JSDOM(`<!DOCTYPE html><html><head><title>Threads</title></head><body>${html}</body></html>`, { url });

const time = iso => `<time datetime="${iso}"><span>2h</span></time>`;

// A feed post card, shaped like the saved pages.
export const postCard = ({ id, author = 'alice', iso = '2026-12-11T02:00:00.000Z', text = 'Hello\nsecond line', imgs = 0, videos = 0, link = null, liked = null }) => `
<div data-pressable-container="true">
  <a href="/@${author}" role="link"><img alt="${author}"></a>
  <a href="/@${author}" role="link"><span dir="auto"><span>${author}</span></span></a>
  <a href="/@${author}/post/${id}" role="link">${time(iso)}</a>
  <div lang="zh-Hant">${text.split('\n').map(l => `<span dir="auto"><span>${l}</span></span>`).join('<br>')}</div>
  ${Array.from({ length: imgs }, (_, i) => `<picture><img src="https://cdn.example/${id}-${i}.jpg"></picture>`).join('')}
  ${Array.from({ length: videos }, () => '<video></video>').join('')}
  ${link ? `<a href="https://l.threads.com/?u=${encodeURIComponent(link)}"><span dir="auto">${link}</span></a>` : ''}
  <div><div><div role="button"><svg>${liked === null ? '' : `<title>${liked ? '收回讚' : '讚'}</title>`}</svg>${liked === null ? '' : '12'}</div></div><div><div role="button"><svg></svg></div></div><div><div role="button"><svg></svg></div></div></div>
</div>`;

// The reply box under the post on a single-post page, with its send button.
export const replyBox = () => `
<div><div role="button"><svg><title>回覆</title></svg></div><div><div contenteditable="true" role="textbox" tabindex="0" data-lexical-editor="true"></div></div><div role="button">回覆</div></div>`;

// An activity item: reply (with permalink), like (with "and N others"), follow (no permalink).
export const activityCard = ({ kind, author = 'bob', iso = '2026-11-24T06:27:16.000Z', id = 'R1', others = '', text = 'reply text', quoted = 'my post' }) => `
<div data-pressable-container="true">
  <a href="/@${author}" role="link"><img alt="${author}"></a>
  <svg></svg>
  <span dir="auto">${others}<div><a href="/@${author}" role="link"><span dir="auto"><span>${author}</span></span></a></div></span>
  <span dir="auto">${time(iso)}</span>
  ${kind === 'reply' ? `<span dir="auto"><span>${quoted}</span></span><a href="/@${author}/post/${id}" role="link"><span dir="auto"><span>${text}</span></span></a>` : ''}
  ${kind === 'like' ? `<a href="/@me/post/${id}" role="link"><span dir="auto"><span>${quoted}</span></span></a>` : ''}
  ${kind === 'follow' ? `<a href="/@${author}" role="link"><span dir="auto"><span>${text}</span></span></a><div role="button"><div>Follow</div></div>` : ''}
</div>`;

// The suggested account beside lists: a card with a profile link and no time.
export const suggestionCard = (author = 'carol') => `
<div data-pressable-container="true"><a href="/@${author}" role="link"><span dir="auto">${author}</span></a><div role="button">Follow</div></div>`;

export const nav = (me = 'me') => `
<div role="navigation">
  <a href="/" role="link">Home</a><a href="/following/" role="link">Following</a>
  <a href="/activity" role="link">Activity</a><a href="/@${me}" role="link">Profile</a>
</div>`;
