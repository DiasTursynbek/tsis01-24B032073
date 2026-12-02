// Firefox compatibility check of the live site over WebDriver BiDi (no packages).
// Usage: node tools/firefox-check.mjs docs/evidence/compatibility   (macOS Firefox path; Node 22+)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OUT = process.argv[2];
const URL = 'https://24b032073.free.nf/';
const PORT = 9555;
const profile = path.join(OUT, 'profile-bidi');
fs.rmSync(profile, { recursive: true, force: true });
fs.mkdirSync(profile, { recursive: true });
const ff = spawn('/Applications/Firefox.app/Contents/MacOS/firefox', ['--headless', '--no-remote', '--profile', profile, `--remote-debugging-port=${PORT}`, '--width=1280', '--height=900'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws; let id = 0; const pending = new Map();
async function connect() {
  for (let i = 0; i < 40; i++) {
    try {
      ws = new WebSocket(`ws://127.0.0.1:${PORT}/session`);
      await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
      ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
      return;
    } catch { await sleep(500); }
  }
  throw new Error('no BiDi connection');
}
const send = (method, params) => new Promise((res, rej) => {
  const i = ++id; pending.set(i, (m) => (m.type === 'error' ? rej(new Error(`${method}: ${m.error} ${m.message}`)) : res(m.result)));
  ws.send(JSON.stringify({ id: i, method, params }));
});

const lines = [];
const log = (s) => { console.log(s); lines.push(s); };
try {
  await connect();
  const s = await send('session.new', { capabilities: {} });
  log(`Browser: ${s.capabilities.browserName} ${s.capabilities.browserVersion} (headless), ${new Date().toISOString()}`);
  const tree = await send('browsingContext.getTree', {});
  const context = tree.contexts[0].context;
  const ev = async (expr) => (await send('script.evaluate', { expression: expr, target: { context }, awaitPromise: true })).result;
  const val = (r) => r && ('value' in r) ? r.value : null;
  await send('browsingContext.navigate', { context, url: URL + '?lang=en', wait: 'none' }).catch(() => {});
  // InfinityFree's bot check reloads the page once; wait until the real site is there
  for (let i = 0; i < 40; i++) {
    let ok = null;
    try { ok = val(await ev("document.readyState === 'complete' ? document.querySelectorAll('[data-section]').length : 0")); } catch { /* page replaced by the redirect */ }
    if (ok === 8) break;
    await sleep(500);
  }
  for (const lang of ['kk', 'ru', 'en']) {
    await ev(`document.querySelector('[data-testid="lang-${lang}"]').click()`);
    let r;
    for (let i = 0; i < 20; i++) {
      r = val(await ev(`JSON.stringify({lang: document.documentElement.lang, title: document.title, h2: document.querySelector('[data-section="education"] h2')?.textContent.trim(), sections: document.querySelectorAll('[data-section]').length, sw: document.documentElement.scrollWidth})`));
      if (r && JSON.parse(r).lang === lang) break;
      await sleep(300);
    }
    const o = JSON.parse(r);
    log(`${o.lang === lang ? 'PASS' : 'FAIL'} click lang-${lang}: html lang=${o.lang}, title="${o.title.slice(0, 50)}", education heading="${o.h2}", ${o.sections} sections, scrollWidth=${o.sw}`);
    const shot = await send('browsingContext.captureScreenshot', { context });
    fs.writeFileSync(path.join(OUT, `firefox-desktop-${lang}.png`), Buffer.from(shot.data, 'base64'));
  }
  await send('browsingContext.setViewport', { context, viewport: { width: 375, height: 812 } });
  await sleep(800);
  const m = JSON.parse(val(await ev("JSON.stringify({sw: document.documentElement.scrollWidth, menu: getComputedStyle(document.querySelector('[data-testid=\"menu\"]')).display})")));
  log(`${m.sw <= 375 ? 'PASS' : 'FAIL'} 375 px viewport: scrollWidth=${m.sw}, menu button display=${m.menu}`);
  const shot = await send('browsingContext.captureScreenshot', { context });
  fs.writeFileSync(path.join(OUT, 'firefox-375-en.png'), Buffer.from(shot.data, 'base64'));
  await send('session.end', {}).catch(() => {});
} catch (e) {
  log('ERROR ' + e.message);
} finally {
  fs.writeFileSync(path.join(OUT, 'firefox-check.txt'), lines.join('\n') + '\n');
  ff.kill();
  fs.rmSync(profile, { recursive: true, force: true });
  setTimeout(() => process.exit(0), 300);
}
