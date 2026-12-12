// Shared by the showcase scripts: paths, a tiny static server for the repo, and ffmpeg.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const here = path.dirname(fileURLToPath(import.meta.url));
export const root = path.resolve(here, '..', '..');

export function language() {
  const lang = process.argv[2];
  if (lang !== 'zh' && lang !== 'en') {
    console.error('Usage: node <script> zh|en');
    process.exit(1);
  }
  return lang;
}

export const docsDir = lang => path.join(root, 'docs', lang);
export const workDir = lang => path.join(here, 'out', lang);

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.svg': 'image/svg+xml',
};

// Serves the repo on 127.0.0.1 at a free port. Resolves to { url, close }.
export function serve() {
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise(done => server.close(done)),
  })));
}

// Runs ffmpeg (from PATH, or the FFMPEG environment variable) and stops on failure.
export function ffmpeg(...args) {
  const r = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
  if (r.error || r.status !== 0) throw new Error(`ffmpeg failed: ${r.error?.message || `exit ${r.status}`}`);
}

// Runs in the page (addInitScript): a visible cursor, a ring on each click, and a keycap for each key.
export const cursor = () => {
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

// Records what the page shows, frame by frame with the time of each. stop() resolves to the frames.
export async function screencast(page, dir, width, height) {
  fs.mkdirSync(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', async f => {
    const file = path.join(dir, `f${String(frames.length).padStart(5, '0')}.jpg`);
    fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
    frames.push({ file, ts: f.metadata.timestamp });
    await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: width, maxHeight: height, everyNthFrame: 1 });
  // Keeps frames coming while nothing changes, so pauses keep their length.
  const ticker = setInterval(() => page.evaluate(() => { document.body.dataset.tick = Date.now(); }).catch(() => {}), 100);
  return {
    async stop() {
      clearInterval(ticker);
      await cdp.send('Page.stopScreencast');
      return frames;
    },
  };
}

// Frames to an MP4 at 30 fps; each frame lasts until the next one.
export function framesToMp4(frames, dir, mp4, last = 1.5) {
  const lines = [];
  frames.forEach((f, i) => {
    const next = frames[i + 1];
    lines.push(`file '${f.file}'`, `duration ${next ? Math.max(0.01, next.ts - f.ts).toFixed(3) : last}`);
  });
  lines.push(`file '${frames[frames.length - 1].file}'`);
  const list = path.join(dir, 'frames.txt');
  fs.writeFileSync(list, lines.join('\n') + '\n');
  ffmpeg('-f', 'concat', '-safe', '0', '-i', list, '-vf', 'fps=30,format=yuv420p',
    '-c:v', 'libx264', '-crf', '22', '-preset', 'slow', '-movflags', '+faststart', '-an', mp4);
}

// A GIF for the README: fps frames a second, width px wide, one palette for the whole clip.
export function mp4ToGif(mp4, gif, fps, width) {
  ffmpeg('-i', mp4, '-vf', `fps=${fps},scale=${width}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=220:stats_mode=diff[p];`
    + '[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', gif);
}
