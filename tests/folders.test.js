import { describe, it, expect } from 'vitest';
import { folderOfPath, folderHref } from '../src/content/folders.js';

describe('folders', () => {
  it('maps addresses to folders', () => {
    expect(folderOfPath('/', 'me')).toBe('inbox');
    expect(folderOfPath('/for_you', 'me')).toBe('inbox');
    expect(folderOfPath('/following/', 'me')).toBe('following');
    expect(folderOfPath('/following', 'me')).toBe('following');
    expect(folderOfPath('/activity', 'me')).toBe('activity');
    expect(folderOfPath('/@me', 'me')).toBe('sent');
    expect(folderOfPath('/@other', 'me')).toBe(null);
    expect(folderOfPath('/@me/post/X', 'me')).toBe(null);
    expect(folderOfPath('/@me', null)).toBe(null);
  });
  it('gives the navigation link address', () => {
    expect(folderHref('following', 'me')).toBe('/following/');
    expect(folderHref('sent', 'me')).toBe('/@me');
    expect(folderHref('sent', null)).toBe(null);
  });
});
