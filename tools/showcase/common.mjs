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
