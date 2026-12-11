import { describe, it, expect } from 'vitest';
import { readPost, readActivity, readThread, myHandle, navLink, topLevelCards, cardById, permalinkOf, likeOf } from '../src/content/parse.js';
import { dom, postCard, activityCard, suggestionCard, nav } from './helpers.js';

describe('readPost', () => {
  it('reads a feed card', () => {
    const doc = dom(postCard({ id: 'P1', imgs: 2, videos: 1, link: 'https://news.example/a' })).window.document;
    const p = readPost(topLevelCards(doc)[0]);
    expect(p).toMatchObject({ id: 'P1', author: 'alice', text: 'Hello\nsecond line', videos: 1, links: ['https://news.example/a'] });
    expect(p.images).toHaveLength(2);
    expect(p.time).toBe(Date.parse('2026-12-11T02:00:00.000Z') / 1000);
  });
  it('a card without a post link is not a post', () => {
    const doc = dom(suggestionCard()).window.document;
    expect(readPost(topLevelCards(doc)[0])).toBe(null);
  });
  it('skips the route Threads keeps hidden', () => {
    const doc = dom(`<div hidden>${postCard({ id: 'OLD' })}</div>${postCard({ id: 'NEW' })}`).window.document;
    expect(topLevelCards(doc).map(c => readPost(c).id)).toEqual(['NEW']);
    expect(cardById(doc, 'OLD')).toBe(null);
    expect(permalinkOf(cardById(doc, 'NEW')).getAttribute('href')).toBe('/@alice/post/NEW');
  });
});

describe('readActivity', () => {
  const read = html => readActivity(topLevelCards(dom(html).window.document)[0]);
  it('reply: the quoted post then the reply, linked to the reply', () => {
    expect(read(activityCard({ kind: 'reply', id: 'R1' }))).toMatchObject({ id: 'R1', postId: 'R1', author: 'bob', others: '', blocks: ['my post', 'reply text'] });
  });
  it('like: keeps "and N others"', () => {
    expect(read(activityCard({ kind: 'like', id: 'P9', others: 'and 223 others' }))).toMatchObject({ postId: 'P9', others: 'and 223 others', blocks: ['my post'] });
  });
  it('follow: no post, an id from who and when', () => {
    const a = read(activityCard({ kind: 'follow', text: 'followed you' }));
    expect(a.postId).toBe(null);
    expect(a.blocks).toEqual(['followed you']);
    expect(a.id).toMatch(/^bob@\d+$/);
  });
  it('suggested accounts are not items', () => {
    expect(read(suggestionCard())).toBe(null);
  });
});

describe('likeOf', () => {
  it('reads whether the post is liked and the count beside the button', () => {
    const doc = dom(postCard({ id: 'A', liked: true }) + postCard({ id: 'B', liked: false }) + postCard({ id: 'C' })).window.document;
    const [a, b, c] = topLevelCards(doc);
    expect(likeOf(a)).toMatchObject({ liked: true, count: '12' });
    expect(readPost(b).liked).toBe(false);
    expect(likeOf(c)).toBe(null);
  });
  it('leaves out what follows the like button: "no replies yet" and the reply box hint', () => {
    const card = postCard({ id: 'A', text: '1111', liked: false }).replace(/<\/div>\s*$/, '<div><span dir="auto">尚無回覆</span></div><div aria-hidden="true"><span dir="auto">回覆alice……</span></div></div>');
    const doc = dom(card.replace('<div lang="zh-Hant">', '<div>')).window.document;
    expect(readPost(topLevelCards(doc)[0]).text).toBe('1111');
  });
});

describe('readThread', () => {
  it('finds the post by id and takes the cards after it as replies', () => {
    const doc = dom([postCard({ id: 'PARENT' }), postCard({ id: 'MAIN' }), postCard({ id: 'R1', author: 'x' }), suggestionCard()].join('')).window.document;
    const th = readThread(doc, 'MAIN');
    expect(th.main.id).toBe('MAIN');
    expect(th.replies.map(r => r.id)).toEqual(['R1']);
    expect(readThread(doc, 'NONE')).toBe(null);
  });

  it('skips the folder card still drawn after the address changed', () => {
    const doc = dom([postCard({ id: 'MAIN' }), postCard({ id: 'OTHER', author: 'x' })].join('')).window.document;
    const feedCard = topLevelCards(doc)[0];
    expect(readThread(doc, 'MAIN', feedCard)).toBe(null);
  });
});

describe('navigation', () => {
  it('finds the own handle and the folder links', () => {
    const doc = dom(nav('kai') + `<div hidden>${nav('old')}</div>`).window.document;
    expect(myHandle(doc)).toBe('kai');
    expect(navLink(doc, '/following/').textContent).toBe('Following');
    expect(navLink(doc, '/nope')).toBe(null);
  });
});
