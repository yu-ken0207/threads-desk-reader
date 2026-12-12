// Makes the store images from the demo page (made-up posts only): five 1280 x 800 screenshots and a
// 440 x 280 promo tile per language, and the 300 x 300 logo. Writes docs/store/.
// Usage: node tools/showcase/store-images.mjs zh|en   (needs Google Chrome and ffmpeg)
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { ffmpeg, language, root, serve, workDir } from './common.mjs';

const lang = language();
const out = path.join(workDir(lang), 'store');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const docs = path.join(root, 'docs', 'store');
fs.mkdirSync(path.join(docs, lang), { recursive: true });
const msgs = JSON.parse(fs.readFileSync(path.join(root, '_locales', lang === 'en' ? 'en' : 'zh_TW', 'messages.json'), 'utf8'));
const t = k => msgs[k].message;

// The toolbar icon drawn again as a vector, so the larger images stay sharp.
const LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">'
  + '<rect x="4" y="4" width="120" height="120" rx="27" fill="#1565c0"/>'
  + '<rect x="28" y="42" width="72" height="44" rx="6" fill="none" stroke="#fff" stroke-width="8"/>'
  + '<path d="M31 46l33 27 33-27" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const logoUrl = `data:image/svg+xml,${encodeURIComponent(LOGO)}`;

const TILE = {
  zh: { line1: '表面上在回信，', line2: '其實在滑 Threads。' },
  en: { line1: 'Looks like email.', line2: "You're on Threads." },
}[lang];

const server = await serve();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-gpu'] });
const raw = name => path.join(out, `${name}.png`);
try {
  // Screenshots: the store asks for 1280 x 800.
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: lang === 'en' ? 'en-US' : 'zh-TW' });
  await page.goto(`${server.url}/tools/showcase/index.html?lang=${lang}&at=16:30`);
  await page.waitForFunction(() => window.demoReady === true);
  const wait = ms => page.waitForTimeout(ms);
  const row = who => page.locator('.row', { hasText: who }).first();
  await row('Coffee Lab').click();
  await wait(1200);
  await page.screenshot({ path: raw('1-inbox') });
  await page.keyboard.press('Backquote');
  await wait(400);
  await page.screenshot({ path: raw('2-boss-key') });
  await page.keyboard.press('Backquote');
  await wait(400);
  await page.locator('.r-actions .act').first().click();
  await page.locator('.c-text').click(); // focus first, or typed letters move through the list
  await page.keyboard.type(lang === 'en' ? 'Looks great! See you there this weekend?' : '看起來好好喝！這週末一起去？');
  await wait(300);
  await page.screenshot({ path: raw('3-reply') });
  await page.locator('.c-cancel').click();
  await page.locator('.card', { hasText: 'image1.jpg' }).click();
  await wait(1000);
  await page.screenshot({ path: raw('4-attachment') });
  // The web mail look: the list, one line a mail.
  await page.locator('.theme').click();
  await page.locator('.opt', { hasText: t('look_web') }).click();
  await page.locator('.back').click();
  await wait(800);
  await page.screenshot({ path: raw('5-web-mail') });
  await page.close();

  // Small promo tile, 440 x 280.
  const tile = await browser.newPage({ viewport: { width: 440, height: 280 } });
  await tile.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    *{margin:0;box-sizing:border-box}
    body{width:440px;height:280px;overflow:hidden;font-family:"Noto Sans CJK TC","Noto Sans TC","Segoe UI",sans-serif;
      background:linear-gradient(135deg,#0b3d91 0%,#1565c0 55%,#1e88e5 100%);color:#fff;padding:34px 36px;display:flex;flex-direction:column;justify-content:center}
    .brand{display:flex;align-items:center;gap:12px;font-size:22px;font-weight:700;margin-bottom:22px}
    .brand img{width:44px;height:44px}
    h1{font-size:${lang === 'en' ? 32 : 34}px;line-height:1.3;font-weight:900}
    h1 .dim{opacity:.72;font-weight:700}
  </style></head><body>
    <div class="brand"><img src="${logoUrl}">Desk Reader</div>
    <h1><span class="dim">${TILE.line1}</span><br>${TILE.line2}</h1>
  </body></html>`);
  await tile.waitForTimeout(300);
  await tile.screenshot({ path: raw('promo-small') });
  await tile.close();

  // Logo for Edge, 300 x 300, the same in every language.
  const logo = await browser.newPage({ viewport: { width: 300, height: 300 } });
  await logo.setContent(`<html><body style="margin:0;background:transparent"><img src="${logoUrl}" width="300" height="300" style="display:block"></body></html>`);
  await logo.screenshot({ path: raw('logo-300'), omitBackground: true });
  await logo.close();
} finally {
  await browser.close();
  await server.close();
}

// Without metadata, like the README pictures.
for (const name of ['1-inbox', '2-boss-key', '3-reply', '4-attachment', '5-web-mail', 'promo-small']) {
  ffmpeg('-i', raw(name), '-map_metadata', '-1', path.join(docs, lang, `${name}.png`));
}
ffmpeg('-i', raw('logo-300'), '-map_metadata', '-1', path.join(docs, 'logo-300.png'));
console.log(`${lang}: store images saved to ${path.relative(root, docs)}`);
