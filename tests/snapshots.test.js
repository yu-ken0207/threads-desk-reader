// Real Threads pages saved on 2026-12-11 for checking the readers. They hold other people's posts, so
// they stay on the computer that saved them (local-snapshots/, not in the repository); skipped without them.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import { topLevelCards, readPost, readActivity, readThread, myHandle, navLink, postIdOf } from '../src/content/parse.js';

const dir = new URL('../local-snapshots/', import.meta.url);
const has = fs.existsSync(dir);
const load = name => new JSDOM(fs.readFileSync(new URL(`${name}.html`, dir), 'utf8')).window.document;

describe.skipIf(!has)('saved Threads pages', () => {
  it('home: every post card reads', () => {
    const doc = load('home');
    const posts = topLevelCards(doc).map(readPost).filter(Boolean);
    expect(posts.length).toBeGreaterThanOrEqual(5);
    expect(posts.filter(p => p.error)).toEqual([]);
    expect(myHandle(doc)).toBeTruthy();
    for (const href of ['/', '/following/', '/activity']) expect(navLink(doc, href), href).not.toBe(null);
  });
  it('activity: items read, suggestions left out', () => {
    const items = topLevelCards(load('activity')).map(readActivity).filter(Boolean);
    expect(items.length).toBe(7);
    expect(items.filter(i => i.error)).toEqual([]);
    expect(items.every(i => i.blocks.length > 0)).toBe(true);
  });
  it('post page: the post is found and replies follow it', () => {
    const doc = load('post2');
    const id = postIdOf(topLevelCards(doc)[0]); // the post comes first on this page
    const th = readThread(doc, id);
    expect(th).not.toBe(null);
    expect(th.replies.length).toBeGreaterThanOrEqual(5);
  });
});
