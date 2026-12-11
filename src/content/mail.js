// Turns what was read from Threads into mails. No chrome.* and no DOM here.
const SUBJECT_MAX = 60; // characters, project-defined

export function splitText(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) return { subject: '', preview: '' };
  const chars = [...lines[0]];
  const subject = chars.length > SUBJECT_MAX ? `${chars.slice(0, SUBJECT_MAX).join('')}…` : lines[0];
  return { subject, preview: lines.slice(1).join(' ') };
}

export function postToMail(post, folder, pageY) {
  const { subject, preview } = splitText(post.text);
  return {
    id: post.id,
    postId: post.id,
    folder,
    pageY,
    from: post.author,
    handle: post.author,
    time: post.time,
    subject,
    preview,
    body: post.text,
    links: post.links,
    images: post.images,
    videos: post.videos,
    liked: post.liked,
  };
}

// The last text block reads best as the subject: the reply, the liked post or "followed you".
export function activityToMail(item, folder, pageY) {
  const last = item.blocks.length ? item.blocks[item.blocks.length - 1] : '';
  const { subject } = splitText(last);
  const rest = item.blocks.slice(0, -1);
  return {
    id: item.id,
    postId: item.postId,
    folder,
    pageY,
    from: item.others ? `${item.author} ${item.others}` : item.author,
    handle: item.author,
    time: item.time,
    subject,
    preview: rest.join(' '),
    body: [...rest, last].filter(Boolean).join('\n\n'),
    links: [],
    images: [],
    videos: 0,
  };
}

const pad = n => String(n).padStart(2, '0');
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const DAY = 86400000;

// Which date heading a mail goes under: today, yesterday, a weekday of this week
// (weeks start on Sunday), last week, or older.
export function dateGroup(sec, now = new Date()) {
  const day = startOfDay(new Date(sec * 1000));
  const today = startOfDay(now);
  const back = Math.round((today - day) / DAY);
  if (back <= 0) return { key: 'today' };
  if (back === 1) return { key: 'yesterday' };
  const weekStart = new Date(today.getTime() - today.getDay() * DAY);
  if (day >= weekStart) return { key: 'weekday', weekday: day.getDay() };
  if (day >= new Date(weekStart.getTime() - 7 * DAY)) return { key: 'lastWeek' };
  return { key: 'older' };
}

// "上午 11:32" / "11:32 AM": the clock in the reader's language, with a space around the day period.
export function clock(d, locale) {
  const parts = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(d);
  const period = parts.find(p => p.type === 'dayPeriod');
  const time = parts.filter(p => p.type !== 'dayPeriod').map(p => p.value).join('').trim();
  if (!period) return time;
  return parts[0].type === 'dayPeriod' ? `${period.value} ${time}` : `${time} ${period.value}`;
}

const weekdayShort = (d, locale) => new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(d);
export const weekdayLong = (weekday, locale) =>
  new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(new Date(2026, 10, 1 + weekday)); // 2026/11/1 is a Sunday

const ymd = d => `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;

// Today: 上午 11:32. Yesterday and this week: (週三) 下午 2:16. Earlier: 2026/12/3.
export function listTime(sec, locale, now = new Date()) {
  const d = new Date(sec * 1000);
  const g = dateGroup(sec, now).key;
  if (g === 'today') return clock(d, locale);
  if (g === 'yesterday' || g === 'weekday') return `(${weekdayShort(d, locale)}) ${clock(d, locale)}`;
  return ymd(d);
}

// 2026/12/11 (週五) 上午 11:32
export function fullTime(sec, locale) {
  const d = new Date(sec * 1000);
  return `${ymd(d)} (${weekdayShort(d, locale)}) ${clock(d, locale)}`;
}

// Attachment names: image1.jpg, image2.jpg, video1.mp4.
export function attachments(mail) {
  const images = mail.images.map((src, i) => ({ key: `image${i + 1}`, name: `image${i + 1}.jpg`, kind: 'image', src }));
  const videos = Array.from({ length: mail.videos }, (_, i) => ({ key: `video${i + 1}`, name: `video${i + 1}.mp4`, kind: 'video' }));
  return [...images, ...videos];
}

// The same post read again: Threads mounts media and full text only some of the time (a video on the
// single-post page can be missing at first), so a later read never takes away what an earlier one saw.
export function mergeMail(old, fresh) {
  const fuller = fresh.body.length >= old.body.length ? fresh : old;
  return {
    ...fresh,
    subject: fuller.subject,
    preview: fuller.preview,
    body: fuller.body,
    links: [...new Set([...old.links, ...fresh.links])],
    images: fresh.images.length >= old.images.length ? fresh.images : old.images,
    videos: Math.max(old.videos, fresh.videos),
  };
}
