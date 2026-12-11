import { describe, it, expect } from 'vitest';
import { createVideoViewer } from '../src/content/video-viewer.js';
import { JSDOM } from 'jsdom';

function setup() {
  const { window } = new JSDOM('<!DOCTYPE html><body><video></video></body>', { pretendToBeVisual: true });
  const video = window.document.querySelector('video');
  video.getBoundingClientRect = () => ({ left: 100, top: 200, right: 500, bottom: 425, width: 400, height: 225 });
  video.scrollIntoView = () => {};
  let paused = false;
  video.pause = () => { paused = true; };
  const host = window.document.createElement('div');
  const calls = [];
  const frame = { loading: t => calls.push(['loading', t]), failed: t => calls.push(['failed', t]), place: r => calls.push(['place', r.left]), hide: () => calls.push(['hide']) };
  const viewer = createVideoViewer({ win: window, host, frame });
  return { viewer, video, host, calls, isPaused: () => paused };
}

describe('video viewer', () => {
  it('cuts a hole where the video is and closes cleanly', async () => {
    const { viewer, video, host, calls, isPaused } = setup();
    await viewer.show('video1.mp4', () => video);
    expect(host.style.clipPath).toContain('100px 200px');
    expect(calls.map(c => c[0])).toEqual(['loading', 'place']);
    viewer.close();
    expect(host.style.clipPath).toBe('');
    expect(isPaused()).toBe(true);
    expect(calls.at(-1)).toEqual(['hide']);
  });
});
