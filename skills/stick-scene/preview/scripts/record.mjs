// Records a stick scene into PNG frames at a fixed step, with ground and floor off.
// usage: node record.mjs --src <scenes.js> --out <dir> [--fps 15] [--theme '<json>'] <scene ...>
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const opt = { src: [], fps: '15' };
const scenes = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--src') opt.src.push(args[++i]);
  else if (a === '--out') opt.out = args[++i];
  else if (a === '--fps') opt.fps = args[++i];
  else if (a === '--theme') opt.theme = args[++i];
  else if (!a.startsWith('--')) scenes.push(a);
}
if (!opt.src.length || !opt.out || !scenes.length) {
  console.error('need --src <scenes.js> --out <dir> <scene ...>');
  process.exit(1);
}
const FPS = Number(opt.fps);

function loadPlaywright() {
  const probe = createRequire(resolve(process.cwd(), 'x.js'));
  try {
    return probe('playwright');
  } catch {}
  for (const p of (process.env.NODE_PATH || '').split(':').filter(Boolean)) {
    try {
      return createRequire(resolve(p, 'x.js'))('playwright');
    } catch {}
  }
  console.error('playwright not found. In a scratch dir: npm i playwright@1.56.1, then run with NODE_PATH=<dir>/node_modules');
  process.exit(1);
}
const pw = loadPlaywright();

const here = dirname(fileURLToPath(import.meta.url));
const template = pathToFileURL(resolve(here, '../templates/preview.html'));
const chrome = '/usr/bin/google-chrome';
const b = await pw.chromium.launch({ executablePath: chrome, headless: true });

for (const id of scenes) {
  const q = new URLSearchParams({ scene: id, frames: 'idle:0', cols: '1', fw: '380', fh: '230' });
  for (const s of opt.src) q.append('src', pathToFileURL(resolve(s)).href);
  if (opt.theme) q.set('theme', opt.theme);

  const p = await b.newPage({ viewport: { width: 520, height: 420 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${template.href}?${q}`);
  await p.waitForSelector('body[data-ready]', { timeout: 15000 }).catch(() => errs.push('scene never became ready'));
  if (errs.length) {
    console.error(`${id}: ${errs.join(' | ')}`);
    await p.close();
    process.exitCode = 2;
    continue;
  }

  const info = await p.evaluate(() => {
    const v = document.querySelector('stick-scene').v;
    v.paused = true;
    v.ground = false;
    v.floor = false;
    return { dur: v.def.dur, w: v.cv.width, h: v.cv.height };
  });
  const n = Math.round(info.dur * FPS);
  const dir = resolve(opt.out, id);
  mkdirSync(dir, { recursive: true });

  for (let i = 0; i <= n; i++) {
    const data = await p.evaluate(
      ({ i, n, fps }) => {
        const v = document.querySelector('stick-scene').v;
        v.on = true;
        v.u = Math.min(1, i / n);
        v.t = i / fps;
        v.draw();
        return v.cv.toDataURL('image/png');
      },
      { i, n, fps: FPS },
    );
    writeFileSync(resolve(dir, `f_${String(i).padStart(3, '0')}.png`), Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'));
  }
  console.log(`${id}: ${n + 1} frames, ${info.w}x${info.h}, ${info.dur}s${errs.length ? ` ERRORS ${errs.join(' | ')}` : ''}`);
  await p.close();
}
await b.close();
