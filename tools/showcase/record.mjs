// Records the demo (index.html here, with made-up mail) the way a person would use it: visible cursor,
// click ripples. Writes docs/<lang>/demo.mp4, demo.gif and the feature screenshots.
// Usage: node tools/showcase/record.mjs zh|en   (needs Google Chrome and ffmpeg)
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { cursor, docsDir, ffmpeg, framesToMp4, language, mp4ToGif, root, screencast, serve, workDir } from './common.mjs';

const lang = language();
const out = workDir(lang);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'frames'), { recursive: true });
const msgs = JSON.parse(fs.readFileSync(path.join(root, '_locales', lang === 'en' ? 'en' : 'zh_TW', 'messages.json'), 'utf8'));
const t = k => msgs[k].message;
const W = 1280, H = 720;

const server = await serve();
// Without --disable-gpu, headless screenshots keep stale tiles where the video shows through.
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-gpu'] });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: lang === 'en' ? 'en-US' : 'zh-TW' });
await context.addInitScript(cursor);
const page = await context.newPage();
await page.goto(`${server.url}/tools/showcase/index.html?lang=${lang}`);
await page.waitForFunction(() => window.demoReady === true);
await page.mouse.move(W / 2, H / 2);

const cast = await screencast(page, path.join(out, 'frames'), W, H);

const wait = ms => page.waitForTimeout(ms);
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

const frames = await cast.stop();
await browser.close();
await server.close();

const docs = docsDir(lang);
fs.mkdirSync(docs, { recursive: true });
const mp4 = path.join(docs, 'demo.mp4');
framesToMp4(frames, out, mp4);
mp4ToGif(mp4, path.join(docs, 'demo.gif'), 10, 900);
for (const name of ['overview', 'photo', 'reply', 'video', 'boss', 'dark', 'web']) {
  ffmpeg('-i', path.join(out, `${name}.png`), '-map_metadata', '-1', path.join(docs, `${name}.png`));
}
console.log(`${lang}: ${frames.length} frames, ${(frames[frames.length - 1].ts - frames[0].ts).toFixed(1)} s, saved to ${path.relative(root, docs)}`);
