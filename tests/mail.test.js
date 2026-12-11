import { describe, it, expect } from 'vitest';
import { splitText, senderName, plain, postToMail, activityToMail, listTime, fullTime, attachments, mergeMail, dateGroup, weekdayLong } from '../src/content/mail.js';

describe('senderName', () => {
  it('reads a handle as a name', () => {
    expect(senderName('coffee.lab')).toBe('Coffee Lab');
    expect(senderName('dev_tom')).toBe('Dev Tom');
    expect(senderName('mia')).toBe('Mia');
    expect(senderName('_')).toBe('_');
  });
});

describe('plain', () => {
  it('takes emoji out and keeps the text', () => {
    expect(plain('好喝 ☕️☕️ 推薦 👍🏻')).toBe('好喝 推薦');
    expect(plain('👨‍👩‍👧 family day 🇹🇼')).toBe('family day');
    expect(plain('週末 2 杯')).toBe('週末 2 杯');
  });
});

describe('splitText', () => {
  it('first line is the subject, the rest the preview', () => {
    expect(splitText('Title\n\nline two\nline three')).toEqual({ subject: 'Title', preview: 'line two line three' });
  });
  it('the subject is the first sentence; the rest of the text is the preview', () => {
    expect(splitText('今天去爬山。風很大，但很值得！\n下次再去')).toEqual({ subject: '今天去爬山', preview: '風很大，但很值得！ 下次再去' });
    expect(splitText('Went hiking today. It was windy.')).toEqual({ subject: 'Went hiking today', preview: 'It was windy.' });
    expect(splitText('真的嗎？我不信')).toEqual({ subject: '真的嗎？', preview: '我不信' });
  });
  it('no comma or full stop at the end; a long sentence stops at a comma that fits', () => {
    expect(splitText('澎湖人的回憶都封存在美味裡，').subject).toBe('澎湖人的回憶都封存在美味裡');
    expect(splitText('澎湖人曾經的回憶都封存在一些美味裡，有人能全部答出這些是哪幾間店嗎')).toEqual({
      subject: '澎湖人曾經的回憶都封存在一些美味裡', preview: '有人能全部答出這些是哪幾間店嗎',
    });
    expect(splitText('好，今天天氣真的非常非常非常非常非常非常好').subject).toBe('好，今天天氣真的非常非常非常非常非常非常…');
  });
  it('a long sentence is cut at about 20 Chinese characters or 40 letters', () => {
    const zh = splitText('字'.repeat(70));
    expect(zh.subject).toBe(`${'字'.repeat(20)}…`);
    expect(zh.preview).toBe('字'.repeat(50));
    expect(splitText('a'.repeat(50)).subject).toBe(`${'a'.repeat(40)}…`);
  });
  it('no text gives an empty subject', () => {
    expect(splitText('')).toEqual({ subject: '', preview: '' });
  });
});

describe('postToMail', () => {
  it('maps a post to a mail', () => {
    const m = postToMail({ id: 'P1', author: 'alice', time: 100, text: 'Hi\nthere', links: [], images: ['a'], videos: 1 }, 'inbox', 40);
    expect(m).toMatchObject({ id: 'P1', postId: 'P1', folder: 'inbox', pageY: 40, from: 'Alice', subject: 'Hi', preview: 'there', body: 'Hi\nthere' });
  });
});

describe('activityToMail', () => {
  it('last block is the subject and "and N others" follows the name', () => {
    const m = activityToMail({ id: 'R1', postId: 'R1', author: 'bob', others: 'and 3 others', time: 5, blocks: ['my post', 'nice'] }, 'activity', 0);
    expect(m).toMatchObject({ from: 'Bob and 3 others', handle: 'bob', subject: 'nice', preview: 'my post', body: 'my post\n\nnice' });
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
