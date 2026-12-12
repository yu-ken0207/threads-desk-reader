import { describe, it, expect } from 'vitest';

// Every content script module must load: one error in any of them leaves the whole mail view blank.
describe('modules', () => {
  it('load without errors', async () => {
    for (const name of ['main', 'driver', 'view', 'parse', 'mail', 'mailbox', 'folders', 'selectors', 'tab-look', 'video-viewer', 'carousel', 'boss', 'keys', 'enter']) {
      await expect(import(`../src/content/${name}.js`), name).resolves.toBeTruthy();
    }
  });
});
