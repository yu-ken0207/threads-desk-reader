// Records the demo (index.html here, with made-up mail) the way a person would use it: visible cursor,
// click ripples. Writes docs/<lang>/demo.mp4, demo.gif and the feature screenshots.
// Usage: node tools/showcase/record.mjs zh|en   (needs Google Chrome and ffmpeg)
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { docsDir, ffmpeg, language, root, serve, workDir } from './common.mjs';

const lang = language();
const out = workDir(lang);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'frames'), { recursive: true });
const msgs = JSON.parse(fs.readFileSync(path.join(root, '_locales', lang === 'en' ? 'en' : 'zh_TW', 'messages.json'), 'utf8'));
const t = k => msgs[k].message;
const W = 1280, H = 720;

const cursor = () => {
  addEventListener('DOMContentLoaded', () => {
    const c = document.createElement('div');
    c.innerHTML = '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M2 1l16 9-7 2-3 7z" fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
    c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-2px,-1px)';
    document.documentElement.append(c);
    addEventListener('mousemove', e => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', e => {
      const r = document.createElement('div');
      r.style.cssText = `position:fixed;left:${e.clientX - 18}px;top:${e.clientY - 18}px;width:36px;height:36px;border-radius:50%;border:3px solid rgba(21,101,192,.85);background:rgba(21,101,192,.18);z-index:2147483646;pointer-events:none;transition:transform .45s ease-out,opacity .45s ease-out`;
      document.documentElement.append(r);
      requestAnimationFrame(() => { r.style.transform = 'scale(1.6)'; r.style.opacity = '0'; });
      setTimeout(() => r.remove(), 500);
    }, true);
    // A key pressed shows as a keycap at the bottom, so the video shows what was pressed.
    const cap = document.createElement('div');
    cap.style.cssText = 'position:fixed;left:50%;bottom:48px;transform:translateX(-50%);z-index:2147483647;pointer-events:none;min-width:44px;padding:8px 14px;border-radius:8px;background:rgba(17,17,17,.82);color:#fff;font:600 22px/1.2 system-ui,sans-serif;text-align:center;opacity:0;transition:opacity .2s';
    document.documentElement.append(cap);
    let hide = 0;
    addEventListener('keydown', e => {
      if (e.composedPath()[0]?.tagName === 'TEXTAREA') return;
      cap.textContent = e.code === 'Backquote' ? '`' : e.key;
      cap.style.opacity = '1';
      clearTimeout(hide);
      hide = setTimeout(() => { cap.style.opacity = '0'; }, 900);
    }, true);
  });
};

const server = await serve();
// Without --disable-gpu, headless screenshots keep stale tiles where the video shows through.
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-gpu'] });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: lang === 'en' ? 'en-US' : 'zh-TW' });
await context.addInitScript(cursor);
const page = await context.newPage();
await page.goto(`${server.url}/tools/showcase/index.html?lang=${lang}`);
await page.waitForFunction(() => window.demoReady === true);
await page.mouse.move(W / 2, H / 2);

const cdp = await context.newCDPSession(page);
const frames = [];
cdp.on('Page.screencastFrame', async f => {
  const file = path.join(out, 'frames', `f${String(frames.length).padStart(5, '0')}.jpg`);
  fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
  frames.push({ file, ts: f.metadata.timestamp });
  await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });

const wait = ms => page.waitForTimeout(ms);
// Keeps the screencast sending frames while nothing changes, so pauses keep their length.
const ticker = setInterval(() => page.evaluate(() => { document.body.dataset.tick = Date.now(); }).catch(() => {}), 100);
async function click(locator, pause = 500) {
  const box = await locator.first().boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 22 });
  await wait(180);
  await page.mouse.down();
  await wait(90);
  await page.mouse.up();
  await wait(pause);
}
const shot = name => page.screenshot({ path: path.join(out, `${name}.png`) });
const row = who => page.locator('.row', { hasText: who });

await wait(1200);
await click(row('Coffee Lab'), 1400);
await shot('overview');
await click(page.locator('.card', { hasText: 'image1.jpg' }), 1800);
await shot('photo');
await click(page.locator('.act.flag'), 900);
await click(page.locator('.r-actions .act').first(), 600);
await page.keyboard.type(lang === 'en' ? 'Looks great! See you there this weekend?' : '看起來好好喝！這週末一起去？', { delay: 70 });
await wait(500);
await shot('reply');
await click(page.locator('.c-send'), 2200);
await click(row('Travel Kai'), 1200);
await click(page.locator('.card', { hasText: 'video1.mp4' }), 3200);
await shot('video');
await click(page.locator('.v-close'), 800);
// The boss key: dull work mail, then back to the same mail.
await page.keyboard.press('Backquote');
await wait(2000); // the keycap has faded
await shot('boss');
await wait(800);
await page.keyboard.press('Backquote');
await wait(1200);
await page.keyboard.press('j');
await wait(900);
await page.keyboard.press('j');
await wait(1100);
await click(page.locator('.folder', { hasText: t('folder_following') }).last(), 1300);
await click(page.locator('.folder', { hasText: t('folder_inbox') }).last(), 800);
await click(page.locator('.tab', { hasText: t('filter_unread') }), 1300);
await click(page.locator('.tab', { hasText: t('filter_all') }), 700);
await click(page.locator('.theme'), 500);
await click(page.locator('.opt', { hasText: t('theme_dark') }), 700);
await click(row('Cat Daily'), 1800);
await shot('dark');
// The web mail look, in light colours: the open mail fills the page, Esc goes back to the list.
await click(page.locator('.theme'), 500);
await click(page.locator('.opt', { hasText: t('theme_light') }), 700);
await click(page.locator('.theme'), 500);
await click(page.locator('.opt', { hasText: t('look_web') }), 1600);
await page.keyboard.press('Escape');
await wait(1200);
await shot('web');
await wait(600);

clearInterval(ticker);
await cdp.send('Page.stopScreencast');
await browser.close();
await server.close();

// Concat list: each frame lasts until the next one.
const lines = [];
frames.forEach((f, i) => {
  const next = frames[i + 1];
  lines.push(`file '${f.file}'`, `duration ${next ? Math.max(0.01, next.ts - f.ts).toFixed(3) : 1.5}`);
});
lines.push(`file '${frames[frames.length - 1].file}'`);
fs.writeFileSync(path.join(out, 'frames.txt'), lines.join('\n') + '\n');

const docs = docsDir(lang);
fs.mkdirSync(docs, { recursive: true });
const mp4 = path.join(docs, 'demo.mp4');
ffmpeg('-f', 'concat', '-safe', '0', '-i', path.join(out, 'frames.txt'), '-vf', 'fps=30,format=yuv420p',
  '-c:v', 'libx264', '-crf', '22', '-preset', 'slow', '-movflags', '+faststart', '-an', mp4);
ffmpeg('-i', mp4, '-vf', 'fps=10,scale=900:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=220:stats_mode=diff[p];'
  + '[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', path.join(docs, 'demo.gif'));
for (const name of ['overview', 'photo', 'reply', 'video', 'boss', 'dark', 'web']) {
  ffmpeg('-i', path.join(out, `${name}.png`), '-map_metadata', '-1', path.join(docs, `${name}.png`));
}
console.log(`${lang}: ${frames.length} frames, ${(frames[frames.length - 1].ts - frames[0].ts).toFixed(1)} s, saved to ${path.relative(root, docs)}`);
