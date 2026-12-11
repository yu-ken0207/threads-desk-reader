// Screenshots of chrome://extensions for the install guide, with the control to press outlined and
// numbered. Writes docs/<lang>/install-*.png. Usage: node tools/showcase/install-shots.mjs zh|en
// Needs Playwright's Chromium (npx playwright-core install chromium) or CHROMIUM=/path/to/chromium:
// Google Chrome no longer loads an unpacked extension from the command line.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { docsDir, language, root } from './common.mjs';

const lang = language();
const out = docsDir(lang);
fs.mkdirSync(out, { recursive: true });
// Only the extension's own files: Chrome refuses a folder holding names that start with "_" (node_modules has some).
const ext = fs.mkdtempSync(path.join(os.tmpdir(), 'dr-ext-'));
for (const name of ['manifest.json', '_locales', 'src', 'icons']) fs.cpSync(path.join(root, name), path.join(ext, name), { recursive: true });
const W = 1280, H = 720;

// Outlines an element (found through shadow roots by a path of selectors) and puts a number beside it.
async function mark(page, chain, label, side = 'below') {
  await page.evaluate(([chain, label, side]) => {
    let node = document;
    for (const sel of chain) node = (node.shadowRoot || node).querySelector(sel);
    const r = node.getBoundingClientRect();
    const box = document.createElement('div');
    box.className = 'dr-mark';
    box.style.cssText = `position:fixed;left:${r.left - 6}px;top:${r.top - 6}px;width:${r.width + 12}px;height:${r.height + 12}px;border:3px solid #e53935;border-radius:8px;z-index:99999;pointer-events:none`;
    const n = document.createElement('div');
    n.className = 'dr-mark';
    n.textContent = label;
    const [x, y] = side === 'right' ? [r.right + 14, r.top + r.height / 2 - 14] : [r.left + r.width / 2 - 14, r.bottom + 12];
    n.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:28px;height:28px;border-radius:50%;background:#e53935;color:#fff;font:bold 16px/28px sans-serif;text-align:center;z-index:99999;pointer-events:none`;
    document.body.append(box, n);
  }, [chain, label, side]);
}
const unmark = page => page.evaluate(() => document.querySelectorAll('.dr-mark').forEach(e => e.remove()));

const temp = [ext];
async function open(withExtension) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dr-install-'));
  temp.push(dir);
  const args = ['--disable-gpu', `--lang=${lang === 'en' ? 'en-US' : 'zh-TW'}`];
  if (withExtension) args.push(`--disable-extensions-except=${ext}`, `--load-extension=${ext}`);
  const ctx = await chromium.launchPersistentContext(dir, {
    executablePath: process.env.CHROMIUM || chromium.executablePath(), headless: true, args, viewport: { width: W, height: H },
    locale: lang === 'en' ? 'en-US' : 'zh-TW',
    // On Linux the browser's own language follows LANGUAGE, not --lang.
    env: { ...process.env, LANGUAGE: lang === 'en' ? 'en_US' : 'zh_TW', LANG: lang === 'en' ? 'en_US.UTF-8' : 'zh_TW.UTF-8' },
  });
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.goto('chrome://extensions');
  await page.waitForTimeout(1000);
  return { ctx, page };
}

const TOGGLE = ['extensions-manager', 'extensions-toolbar', '#devMode'];
const LOAD = ['extensions-manager', 'extensions-toolbar', '#loadUnpacked'];
const CLIP = { x: 0, y: 0, width: W, height: 470 };
const CARD = ['extensions-manager', 'extensions-item-list', 'extensions-item'];

{
  const { ctx, page } = await open(false);
  await mark(page, TOGGLE, '1');
  await page.screenshot({ path: path.join(out, 'install-devmode.png'), clip: CLIP });
  await unmark(page);
  await page.evaluate(chain => {
    let node = document;
    for (const sel of chain) node = (node.shadowRoot || node).querySelector(sel);
    node.click();
  }, TOGGLE);
  await page.waitForTimeout(800);
  await mark(page, LOAD, '2');
  await page.screenshot({ path: path.join(out, 'install-load.png'), clip: CLIP });
  await ctx.close();
}
{
  const { ctx, page } = await open(true);
  await page.evaluate(chain => {
    let node = document;
    for (const sel of chain) node = (node.shadowRoot || node).querySelector(sel);
    node.click();
  }, TOGGLE);
  await page.waitForTimeout(800);
  await mark(page, CARD, '3', 'right');
  await page.screenshot({ path: path.join(out, 'install-done.png'), clip: CLIP });
  await ctx.close();
}
for (const dir of temp) fs.rmSync(dir, { recursive: true, force: true });
console.log(`${lang}: install screenshots saved to ${path.relative(root, out)}`);
