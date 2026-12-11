import { describe, it, expect } from 'vitest';
import { splitText, postToMail, activityToMail, listTime, fullTime, attachments, mergeMail, dateGroup, weekdayLong } from '../src/content/mail.js';

describe('splitText', () => {
  it('first line is the subject, the rest the preview', () => {
    expect(splitText('Title\n\nline two\nline three')).toEqual({ subject: 'Title', preview: 'line two line three' });
  });
  it('cuts the subject at 60 characters', () => {
    const { subject } = splitText('字'.repeat(70));
    expect([...subject]).toHaveLength(61);
    expect(subject.endsWith('…')).toBe(true);
  });
  it('no text gives an empty subject', () => {
    expect(splitText('')).toEqual({ subject: '', preview: '' });
  });
});

describe('postToMail', () => {
  it('maps a post to a mail', () => {
    const m = postToMail({ id: 'P1', author: 'alice', time: 100, text: 'Hi\nthere', links: [], images: ['a'], videos: 1 }, 'inbox', 40);
    expect(m).toMatchObject({ id: 'P1', postId: 'P1', folder: 'inbox', pageY: 40, from: 'alice', subject: 'Hi', preview: 'there', body: 'Hi\nthere' });
  });
});

describe('activityToMail', () => {
  it('last block is the subject and "and N others" follows the name', () => {
    const m = activityToMail({ id: 'R1', postId: 'R1', author: 'bob', others: 'and 3 others', time: 5, blocks: ['my post', 'nice'] }, 'activity', 0);
    expect(m).toMatchObject({ from: 'bob and 3 others', handle: 'bob', subject: 'nice', preview: 'my post', body: 'my post\n\nnice' });
  });
});

describe('time', () => {
  const now = new Date(2026, 11, 11, 15, 0); // a Friday
  const sec = d => Math.floor(d.getTime() / 1000);
  it('today shows the clock', () => expect(listTime(sec(new Date(2026, 11, 11, 9, 5)), 'zh-TW', now)).toBe('上午 9:05'));
  it('this week shows the weekday', () => expect(listTime(sec(new Date(2026, 11, 9, 14, 16)), 'zh-TW', now)).toBe('(週三) 下午 2:16'));
  it('earlier shows the date', () => expect(listTime(sec(new Date(2026, 11, 3, 9, 5)), 'zh-TW', now)).toBe('2026/12/3'));
  it('English puts the period after', () => expect(listTime(sec(new Date(2026, 11, 11, 9, 5)), 'en', now)).toBe('9:05 AM'));
  it('full time', () => expect(fullTime(sec(new Date(2026, 11, 11, 11, 32)), 'zh-TW')).toBe('2026/12/11 (週五) 上午 11:32'));
  it('groups by day', () => {
    const g = d => dateGroup(sec(d), now);
    expect(g(new Date(2026, 11, 11, 1))).toEqual({ key: 'today' });
    expect(g(new Date(2026, 11, 10, 1))).toEqual({ key: 'yesterday' });
    expect(g(new Date(2026, 11, 7, 1))).toEqual({ key: 'weekday', weekday: 1 });
    expect(g(new Date(2026, 11, 5, 1))).toEqual({ key: 'lastWeek' });
    expect(g(new Date(2026, 10, 20, 1))).toEqual({ key: 'older' });
  });
  it('weekday names', () => expect(weekdayLong(3, 'zh-TW')).toBe('星期三'));
});

describe('attachments', () => {
  it('names images and videos', () => {
    expect(attachments({ images: ['x', 'y'], videos: 1 }).map(a => a.name)).toEqual(['image1.jpg', 'image2.jpg', 'video1.mp4']);
  });
});

describe('mergeMail', () => {
  const m = extra => ({ id: 'A', subject: 's', preview: '', body: 'short', links: [], images: [], videos: 0, pageY: 0, ...extra });
  it('a later read with fewer media or less text keeps what was seen', () => {
    const merged = mergeMail(m({ body: 'longer text', videos: 1, images: ['a'] }), m({ pageY: 50 }));
    expect(merged).toMatchObject({ body: 'longer text', videos: 1, images: ['a'], pageY: 50 });
  });
  it('a later read with more takes it', () => {
    expect(mergeMail(m(), m({ body: 'much longer', images: ['a', 'b'], links: ['u'] }))).toMatchObject({ body: 'much longer', images: ['a', 'b'], links: ['u'] });
  });
});
