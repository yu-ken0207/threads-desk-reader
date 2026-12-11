import { describe, it, expect } from 'vitest';
import { createMailbox } from '../src/content/mailbox.js';

describe('mailbox', () => {
  it('keeps first-seen order, refreshes repeats, counts unread per folder', () => {
    const b = createMailbox();
    expect(b.add('inbox', [{ id: 'a', v: 1 }, { id: 'b' }])).toBe(2);
    expect(b.add('inbox', [{ id: 'a', v: 2 }, { id: 'c' }])).toBe(1);
    expect(b.list('inbox').map(m => m.id)).toEqual(['a', 'b', 'c']);
    expect(b.get('inbox', 'a').v).toBe(2);
    b.markRead('b');
    expect(b.unread('inbox')).toBe(2);
    expect(b.list('sent')).toEqual([]);
  });
});
