// Turns what was read from Threads into mails. No chrome.* and no DOM here.
const SUBJECT_WIDTH = 40; // columns, a CJK character counting two: about 20 Chinese characters, project-defined
const WIDE = /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6\u{20000}-\u{3FFFD}]/u;
const SENTENCE_END = /[。！？!?；;]/;
const PAUSE = /[，、：:]/;
const SUBJECT_MIN = 6; // characters before a comma for it to end the subject, project-defined

// Like a work mail: the subject is the first sentence, kept short; the rest of the text is the preview.
export function splitText(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) return { subject: '', preview: '' };
  const chars = [...lines[0]];
  let cut = chars.length;
  let cutShort = false;
  let pause = -1; // just after the last comma that fits
  let width = 0;
  for (let i = 0; i < chars.length; i += 1) {
    width += WIDE.test(chars[i]) ? 2 : 1;
    if (width > SUBJECT_WIDTH) {
      // Too long: stop at a comma when one leaves a subject worth reading, else cut and mark it.
      if (pause >= SUBJECT_MIN) cut = pause;
      else {
        cut = i;
        cutShort = true;
      }
      break;
    }
    if (SENTENCE_END.test(chars[i]) || (chars[i] === '.' && chars[i + 1] === ' ')) {
      cut = i + 1;
      break;
    }
    if (PAUSE.test(chars[i]) || (chars[i] === ',' && chars[i + 1] === ' ')) pause = i + 1;
  }
  let subject = chars.slice(0, cut).join('').trim();
  // A subject does not end in a full stop or a comma; ! and ? stay.
  if (cutShort) subject += '…';
  else subject = subject.replace(/[。.，,、：:；;]+$/, '');
  const rest = chars.slice(cut).join('').trim();
  return { subject, preview: [rest, ...lines.slice(1)].filter(Boolean).join(' ') };
}

// "coffee.lab" reads as a name: "Coffee Lab".
export const senderName = handle => handle.split(/[._]+/).filter(Boolean)
  .map(w => w[0].toUpperCase() + w.slice(1)).join(' ') || handle;

// Emoji give a social post away in the list; the reading pane keeps them.
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\u20E3]/gu;
export const plain = text => text.replace(EMOJI, '').replace(/\s{2,}/g, ' ').trim();

export function postToMail(post, folder, pageY) {
  const { subject, preview } = splitText(post.text);
  return {
    id: post.id,
    postId: post.id,
    folder,
    pageY,
    from: senderName(post.author),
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
    from: item.others ? `${senderName(item.author)} ${item.others}` : senderName(item.author),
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
