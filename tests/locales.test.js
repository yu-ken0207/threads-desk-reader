import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const read = loc => JSON.parse(fs.readFileSync(new URL(`../_locales/${loc}/messages.json`, import.meta.url), 'utf8'));

describe('locales', () => {
  it('both languages have the same keys, and every key in the code exists', () => {
    const en = read('en');
    const zh = read('zh_TW');
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    const dir = new URL('../src/', import.meta.url);
    const code = fs.readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.js'))
      .map(f => fs.readFileSync(new URL(f.replaceAll('\\', '/'), dir), 'utf8')).join('\n');
    const used = new Set([...code.matchAll(/\bt\('([A-Za-z_]+)'/g), ...code.matchAll(/getMessage\('([A-Za-z_]+)'/g)].map(m => m[1]));
    for (const f of ['inbox', 'following', 'activity', 'sent']) used.add(`folder_${f}`);
    for (const m of ['auto', 'light', 'dark']) used.add(`theme_${m}`);
    for (const m of ['desk', 'web']) used.add(`look_${m}`);
    for (const k of ['filter_all', 'filter_unread', 'group_today', 'group_yesterday', 'group_lastWeek', 'group_older', 'kind_image', 'kind_video']) used.add(k);
    for (const k of used) expect(en, k).toHaveProperty(k);
  });
});
