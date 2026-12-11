import { describe, it, expect } from 'vitest';
import { dom } from './helpers.js';

describe('tab look', () => {
  it('keeps the inbox title and icon, and gives Threads its own back', async () => {
    const { window } = dom('');
    globalThis.MutationObserver = window.MutationObserver;
    const { createTabLook } = await import('../src/content/tab-look.js');
    const doc = window.document;
    const icon = doc.createElement('link');
    icon.rel = 'icon';
    icon.href = '/t.ico';
    doc.head.append(icon);
    const tab = createTabLook(doc);
    tab.set('Inbox (3)');
    expect(doc.title).toBe('Inbox (3)');
    expect(icon.getAttribute('href')).toMatch(/^data:image\/svg\+xml/);
    doc.title = 'Threads page 2';
    await new Promise(r => setTimeout(r, 0));
    expect(doc.title).toBe('Inbox (3)');
    tab.restore();
    expect(doc.title).toBe('Threads page 2');
    expect(icon.getAttribute('href')).toBe('/t.ico');
  });
});
