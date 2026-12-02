// Renders video/scene.html to PNG frames with Playwright's Chromium.
//
//   node video/render.mjs [--out video/frames] [--seed 15] [--warm 15] [--at 1.5,8,20]
//
// Serves the repository on a local port (the scene steps game/index.html in a frame of the same origin), then walks
// the timeline in order, since the game is simulated forward frame by frame. Writes scene_%05d.png (the scene,
// opaque) for every frame, code_%05d.png (the typed referral code, transparent) for every frame from the end card's
// start, and events.json (the game's fares and crashes, for the soundtrack). --at writes only preview stills.
// PLAYWRIGHT_DIR names a folder whose node_modules holds playwright; CHROMIUM names the browser binary.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i < 0 ? dflt : args[i + 1]; };
const out = resolve(opt('out', join(here, 'frames')));
const seed = Number(opt('seed', 15));
const warm = Number(opt('warm', 15));
const at = opt('at', null)?.split(',').map(Number);

const pwDir = process.env.PLAYWRIGHT_DIR ?? join(homedir(), '.makefun/tools');
const { chromium } = createRequire(join(pwDir, 'package.json'))('playwright');
const exe = process.env.CHROMIUM ?? join(homedir(), '.cache/ms-playwright/chromium-1223/chrome-linux64/chrome');

// a static server for the repository, local only
const TYPES = { '.html': 'text/html', '.woff2': 'font/woff2', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const file = join(root, path);
  if (!file.startsWith(root) || !existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const problems = [];
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
page.on('pageerror', (e) => problems.push(String(e)));
page.on('requestfailed', (r) => problems.push(`failed: ${r.url()}`));
page.on('request', (r) => { if (!r.url().startsWith(origin) && !r.url().startsWith('data:')) problems.push(`external: ${r.url()}`); });
await page.goto(`${origin}/video/scene.html?seed=${seed}&warm=${warm}`);
await page.evaluate(() => window.SCENE.ready);
const fontsOk = await page.evaluate(() =>
  document.fonts.check("900 40px 'Inter'") && document.fonts.check("700 62px 'JetBrains Mono'"));
if (!fontsOk) { console.error('fonts did not load (build.sh fetches them into video/cache/fonts)'); process.exit(1); }

const { DUR, CARD, FPS } = await page.evaluate(() => window.SCENE);
const grab = async (id) => {
  const url = await page.evaluate((id) => document.getElementById(id).toDataURL('image/png'), id);
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
};
const frames = Math.round(DUR * FPS);
const codeFrom = Math.floor(CARD * FPS);
const last = at ? Math.max(...at) : DUR;
for (let i = 0; i < frames && i / FPS <= last + 1e-9; i++) {
  const t = i / FPS;
  await page.evaluate((t) => { window.SCENE.render(t); window.SCENE.renderCode(t); }, t);
  if (at) {
    if (at.some((a) => Math.abs(a - t) < 0.5 / FPS)) {
      await page.screenshot({ path: join(out, `preview_${t.toFixed(2)}.png`) });
    }
    continue;
  }
  writeFileSync(join(out, `scene_${String(i).padStart(5, '0')}.png`), await grab('scene'));
  if (i >= codeFrom) writeFileSync(join(out, `code_${String(i - codeFrom).padStart(5, '0')}.png`), await grab('code'));
  if (i % 60 === 0) process.stdout.write(`frame ${i}/${frames}\r`);
}
const events = await page.evaluate(() => window.SCENE.events);
writeFileSync(join(out, 'events.json'), JSON.stringify({ seed, fps: FPS, dur: DUR, card: CARD, events }, null, 1) + '\n');
console.log(`\n${at ? 'previews' : `${frames} frames`} from seed ${seed}; game events: ` +
  events.map((e) => `${e.type}@${e.t.toFixed(1)}`).join(' '));
await browser.close();
server.close();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
