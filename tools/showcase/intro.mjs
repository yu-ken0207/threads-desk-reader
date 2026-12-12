// Records the way in: a made-up social feed, the toolbar button, the posts becoming mail, one mail opened,
// and back to the feed. Writes docs/<lang>/intro.mp4 and intro.gif (16:9) and intro-vertical.mp4
// (9:16, with a line of text above and below, for short-video posts). It loops: it starts and ends on
// the feed with the cursor in the same place.
// Usage: node tools/showcase/intro.mjs zh|en   (needs Google Chrome and ffmpeg)
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { cursor, docsDir, ffmpeg, framesToMp4, language, mp4ToGif, root, screencast, serve, workDir } from './common.mjs';

const lang = language();
const out = path.join(workDir(lang), 'intro');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const W = 1280, H = 720;
const REST = { x: 760, y: 360 }; // where the cursor starts and ends
const CAPTION = {
  zh: ['表面上在回信，\n其實在滑 Threads', '按一下變收件匣，再按一下變回來'],
  en: ["Looks like email.\nIt's Threads.", 'One click in, one click back'],
}[lang];

const server = await serve();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-gpu'] });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: lang === 'en' ? 'en-US' : 'zh-TW' });
await context.addInitScript(cursor);
const page = await context.newPage();
await page.goto(`${server.url}/tools/showcase/index.html?lang=${lang}&at=16:30&intro`);
await page.waitForFunction(() => window.demoReady === true);
await page.mouse.move(REST.x, REST.y);

const wait = ms => page.waitForTimeout(ms);
// The screencast sends too few frames for a 0.7 s move, so the page's animations run SLOW times slower
// while it plays, and those stretches are sped up again when the video is made.
const SLOW = 4;
const cdp = await context.newCDPSession(page);
await cdp.send('Animation.enable');
const spans = [];
async function slowly(ms) {
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / SLOW });
  const from = Date.now() / 1000;
  await wait(ms * SLOW);
  spans.push([from, Date.now() / 1000]);
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 });
}
const squeeze = list => {
  let cut = 0;
  let prev = list[0].ts;
  return list.map(f => {
    const span = spans.find(([a, b]) => f.ts > a && prev < b);
    const step = f.ts - prev;
    if (span) cut += step - step / SLOW;
    prev = f.ts;
    return { ...f, ts: f.ts - cut };
  });
};
async function click(locator, pause, slow = 0) {
  const box = await locator.first().boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 26 });
  await wait(220);
  await page.mouse.down();
  await wait(90);
  await page.mouse.up();
  if (slow) await slowly(slow);
  await wait(pause);
}

const cast = await screencast(page, path.join(out, 'frames'), W, H);
await wait(900);
await click(page.locator('#ext'), 800, 800);
await click(page.locator('.row', { hasText: 'Coffee Lab' }), 1800);
await click(page.locator('#ext'), 500, 300);
await page.mouse.move(REST.x, REST.y, { steps: 26 });
await wait(500);
const frames = squeeze(await cast.stop());
await browser.close();

// The vertical frame: the caption lines on a plain background, the clip goes in the middle.
const vw = 1080, vh = 1920, clipH = Math.round(vw * H / W);
const bg = await chromium.launch({ channel: 'chrome', headless: true });
const card = await bg.newPage({ viewport: { width: vw, height: vh } });
await card.setContent(`<!DOCTYPE html><meta charset="utf-8"><body style="margin:0;width:${vw}px;height:${vh}px;background:#0f2742;color:#fff;
  font-family:'Segoe UI',system-ui,'Noto Sans CJK TC','Microsoft JhengHei',sans-serif;display:grid;grid-template-rows:1fr ${clipH}px 1fr;text-align:center">
  <div style="display:flex;align-items:flex-end;justify-content:center;padding:0 70px 90px;font-size:72px;font-weight:700;line-height:1.3;white-space:pre-line"></div><div></div>
  <div style="padding:90px 70px 0;font-size:44px;line-height:1.4;opacity:.85"></div></body>`);
await card.evaluate(lines => {
  const [top, , bottom] = document.body.children;
  top.textContent = lines[0];
  bottom.textContent = lines[1];
}, CAPTION);
const back = path.join(out, 'vertical-bg.png');
await card.screenshot({ path: back });
await bg.close();
await server.close();

const docs = docsDir(lang);
fs.mkdirSync(docs, { recursive: true });
const mp4 = path.join(docs, 'intro.mp4');
framesToMp4(frames, out, mp4, 0.2);
mp4ToGif(mp4, path.join(docs, 'intro.gif'), 15, 900);
ffmpeg('-loop', '1', '-i', back, '-i', mp4, '-filter_complex', `[1:v]scale=${vw}:${clipH}:flags=lanczos[c];[0:v][c]overlay=0:(H-h)/2:shortest=1,format=yuv420p`,
  '-r', '30', '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', '-an', path.join(docs, 'intro-vertical.mp4'));
console.log(`${lang}: ${frames.length} frames, ${(frames[frames.length - 1].ts - frames[0].ts).toFixed(1)} s, saved to ${path.relative(root, docs)}`);
