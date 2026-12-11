import { describe, it, expect } from 'vitest';
import { bossMails } from '../src/content/boss.js';

describe('bossMails', () => {
  const now = new Date(2026, 11, 11, 15, 0).getTime();
  it('Chinese and English have the same mails, recent and without links to Threads', () => {
    const zh = bossMails('zh', now);
    const en = bossMails('en', now);
    expect(zh.map(m => m.id)).toEqual(en.map(m => m.id));
    for (const m of [...zh, ...en]) {
      expect(m.postId).toBe(null);
      expect(m.time * 1000).toBeLessThan(now);
      expect(m.preview).toBeTruthy();
      expect(m.body).not.toMatch(/threads/i);
    }
    expect(zh[0].subject).toContain('會議');
  });
  it('sent in office hours: before 9:30 the newest is from the day before', () => {
    const at = ms => { const d = new Date(ms * 1000); return [d.getDate(), d.getHours(), d.getMinutes()]; };
    expect(at(bossMails('en', new Date(2026, 11, 11, 15, 0).getTime())[0].time)).toEqual([11, 9, 12]);
    expect(at(bossMails('en', new Date(2026, 11, 11, 0, 20).getTime())[0].time)).toEqual([10, 9, 12]);
  });
  it('another language falls back to English', () => {
    expect(bossMails('ja', now)[0].from).toBe(bossMails('en', now)[0].from);
  });
});
