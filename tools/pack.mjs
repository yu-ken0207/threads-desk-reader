// Builds the two zips from the last commit (uncommitted changes are left out):
//   dist/threads-desk-reader.zip          for GitHub Releases: one folder to unzip and load
//   dist/desk-reader-store-<version>.zip  for the Chrome Web Store and Edge Add-ons: manifest.json at the top
// git archive keeps the LF line endings set in .gitattributes on every system.
// Usage: npm run pack
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILES = ['manifest.json', '_locales', 'src', 'icons', 'LICENSE'];

const git = (...args) => {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args[0]} failed: ${r.stderr.trim()}`);
  return r.stdout;
};

const dirty = git('status', '--porcelain', '--', ...FILES).trim();
if (dirty) console.warn(`Not committed, so not in the zips:\n${dirty}`);

const { version } = JSON.parse(git('show', 'HEAD:manifest.json'));
const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });
const release = path.join(dist, 'threads-desk-reader.zip');
const store = path.join(dist, `desk-reader-store-${version}.zip`);
git('archive', '--format=zip', '-o', release, '--prefix=threads-desk-reader/', 'HEAD', ...FILES);
git('archive', '--format=zip', '-o', store, 'HEAD', ...FILES);
for (const f of [release, store]) console.log(`${path.relative(root, f)}  ${fs.statSync(f).size} bytes`);
console.log(`version ${version} from commit ${git('rev-parse', '--short', 'HEAD').trim()}`);
