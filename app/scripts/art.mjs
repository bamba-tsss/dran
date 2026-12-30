// Draws our own scenes into assets/. The icons come from .design/branding/app-alemao/logo/logo.py. Needs a Chromium: CHROME=/path/to/chrome node scripts/art.mjs [scene ...]
// Only the named scenes are drawn, or all of them. Pictures that were replaced by hand are lost, so name the ones you need.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { S } from './scenes.mjs';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');
const tmp = mkdtempSync(join(tmpdir(), 'dran-'));
mkdirSync(join(out, 'art'), { recursive: true });
function shot(file, px, box, inner, bg = '') {
  const page = join(tmp, 'p.html');
  writeFileSync(page, `<meta charset="utf-8"><style>*{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="${box}">${bg}${inner}</svg>`);
  execFileSync(process.env.CHROME, ['--headless', '--hide-scrollbars', '--default-background-color=00000000', `--window-size=${px},${px}`, `--screenshot=${join(out, file)}`, pathToFileURL(page).href], { stdio: 'ignore' });
}
const only = process.argv.slice(2);
for (const [name, draw] of Object.entries(S)) if (!only.length || only.includes(name)) shot(`art/${name}.png`, 720, name === 'think' ? '0 0 360 360' : '-8 -12 376 376', draw(3));
