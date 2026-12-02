#!/usr/bin/env node
// Browser tests through the Chrome DevTools Protocol. Node 20+ (global fetch and WebSocket), no packages.
// Usage: BASE_URL=http://localhost:8080 node tools/browser-tests.mjs
// Env: CHROME (path to Chrome), BASE_URL.
// On Node 20 the global WebSocket may need:  node --experimental-websocket tools/browser-tests.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = (process.env.BASE_URL || 'http://localhost:8080').replace(/\/+$/, '');
const IS_HTTPS = BASE.startsWith('https://');
// Owner change: runs against the deployed https site keep their own evidence folder, so they never overwrite the local run.
const OUT_NAME = IS_HTTPS ? 'auto-deployed' : 'auto';
const OUT = path.join(ROOT, 'docs', 'evidence', OUT_NAME);
const LANGS = ['kk', 'ru', 'en'];
const SECTIONS = ['intro', 'education', 'subjects', 'activities', 'projects', 'plans', 'contact', 'privacy'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const withTimeout = (p, ms, label) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${label} timed out after ${ms} ms`)), ms))]);

// Helper injected into every document (defines only a global function, does not touch the page).
const HELPER = `window.__vis = function (el) {
  if (!el || el.getClientRects().length === 0) return false;
  var r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return false;
  if (getComputedStyle(el).visibility !== 'visible') return false;
  return el.checkVisibility ? el.checkVisibility() : true;
};`;

// ---------------------------------------------------------------- CDP client
class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Set();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : String(ev.data));
      if (msg.id) {
        const p = this.pending.get(msg.id);
        if (!p) return;
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(`${p.method}: ${msg.error.message}`));
        else p.resolve(msg.result);
      } else {
        for (const l of [...this.listeners]) l(msg);
      }
    });
    ws.addEventListener('close', () => {
      for (const p of this.pending.values()) p.reject(new Error('DevTools connection closed'));
      this.pending.clear();
    });
  }

  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', () => reject(new Error('WebSocket connection to Chrome failed')), { once: true });
    });
    return new Cdp(ws);
  }

  send(method, params = {}, sessionId) {
    const id = ++this.id;
    const msg = { id, method, params };
    if (sessionId) msg.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify(msg));
    });
  }
}

class Page {
  constructor(cdp, sessionId, targetId, contextId) {
    this.cdp = cdp;
    this.sessionId = sessionId;
    this.targetId = targetId;
    this.contextId = contextId;
    this.requests = [];
    this.responses = [];
    this.waiters = new Set();
    this.handler = (msg) => {
      if (msg.sessionId !== sessionId) return;
      this.onEvent(msg.method, msg.params);
    };
    cdp.listeners.add(this.handler);
  }

  onEvent(method, params) {
    if (method === 'Network.requestWillBeSent') this.requests.push({ url: params.request.url, type: params.type });
    if (method === 'Network.responseReceived') this.responses.push({ url: params.response.url, status: params.response.status, type: params.type });
    for (const w of [...this.waiters]) {
      if (w.method === method) {
        this.waiters.delete(w);
        clearTimeout(w.timer);
        w.resolve(params);
      }
    }
  }

  send(method, params) { return this.cdp.send(method, params, this.sessionId); }

  waitEvent(method, timeout = 20000) {
    const p = new Promise((resolve, reject) => {
      const w = { method, resolve };
      w.timer = setTimeout(() => { this.waiters.delete(w); reject(new Error(`timeout waiting for ${method}`)); }, timeout);
      this.waiters.add(w);
    });
    p.catch(() => {});
    return p;
  }

  async goto(url) {
    const loaded = this.waitEvent('Page.loadEventFired');
    const r = await this.send('Page.navigate', { url });
    if (r.errorText) throw new Error(`navigation to ${url} failed: ${r.errorText}`);
    await loaded;
    await this.passHostChallenge();
  }

  // Owner addition (deployment): InfinityFree's free plan first serves a bot-check page (/aes.js) that sets a
  // cookie and redirects to the same URL. A real browser passes it automatically; the tests wait for that
  // redirect so they check the real site and not the bot-check page. Nothing on the site itself is skipped.
  async passHostChallenge() {
    for (let i = 0; i < 3; i++) {
      let challenge = false;
      try {
        challenge = await this.eval(() => !!document.querySelector('script[src="/aes.js"]') && !document.querySelector('[data-section]'));
      } catch { challenge = true; /* context replaced by the redirect */ }
      if (!challenge) return;
      try { await this.waitEvent('Page.loadEventFired', 20000); } catch { /* checked again below */ }
    }
  }

  async reload() {
    const loaded = this.waitEvent('Page.loadEventFired');
    await this.send('Page.reload', {});
    await loaded;
    await this.passHostChallenge();
  }

  async eval(fn, ...args) {
    const expression = typeof fn === 'function' ? `(${fn.toString()})(...${JSON.stringify(args)})` : fn;
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) {
      throw new Error('page error: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    }
    return r.result.value;
  }

  async waitFor(desc, fn, args = [], timeout = 6000) {
    const end = Date.now() + timeout;
    let last;
    while (Date.now() < end) {
      try {
        last = await this.eval(fn, ...args);
        if (last) return last;
      } catch (e) {
        last = e.message;
      }
      await sleep(50);
    }
    throw new Error(`timeout (${timeout} ms) waiting for ${desc}; last=${JSON.stringify(last)}`);
  }

  async click(selector) {
    const probe = () => this.eval((sel) => {
      const el = document.querySelector(sel);
      if (!el) return { error: 'not found' };
      let r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) {
        el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
        r = el.getBoundingClientRect();
      }
      if (r.width === 0 || r.height === 0) return { error: 'not visible (zero size)' };
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const hit = document.elementFromPoint(x, y);
      if (!hit || !(hit === el || el.contains(hit))) return { error: 'covered by ' + (hit ? hit.tagName + '.' + hit.className : 'nothing') };
      return { x, y };
    }, selector);
    const pt = await probe();
    if (pt.error) throw new Error(`cannot click ${selector}: ${pt.error}`);
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x, y: pt.y });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
  }

  async typeInto(selector, text) {
    await this.click(selector);
    await this.eval((sel) => document.querySelector(sel).select(), selector);
    await this.send('Input.insertText', { text });
  }

  async press(key, code, vk) {
    const base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
    await this.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  }

  async screenshot(file) {
    const r = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  }

  async close() {
    this.cdp.listeners.delete(this.handler);
    try { await this.cdp.send('Target.closeTarget', { targetId: this.targetId }); } catch { /* ignore */ }
    try { await this.cdp.send('Target.disposeBrowserContext', { browserContextId: this.contextId }); } catch { /* ignore */ }
  }
}

// ---------------------------------------------------------------- Chrome
function startChrome() {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tsis01-chrome-'));
  const args = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${userDir}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', 'about:blank'];
  const proc = spawn(CHROME, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = new Promise((resolve, reject) => {
    let buf = '';
    const timer = setTimeout(() => reject(new Error('Chrome did not print the DevTools URL within 30 s')), 30000);
    proc.stderr.on('data', (d) => {
      buf += d.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    proc.on('error', (e) => { clearTimeout(timer); reject(new Error(`cannot start Chrome at "${CHROME}": ${e.message} (set CHROME=...)`)); });
    proc.on('exit', (code) => { clearTimeout(timer); reject(new Error(`Chrome exited early with code ${code}`)); });
  });
  wsUrl.catch(() => {});
  return { proc, userDir, wsUrl };
}

// ---------------------------------------------------------------- test helpers
let cdp;
let chromeUA = '';

async function newPage({ mobile = false, reducedMotion = false } = {}) {
  const { browserContextId } = await cdp.send('Target.createBrowserContext');
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const page = new Page(cdp, sessionId, targetId, browserContextId);
  await page.send('Page.enable');
  await page.send('Network.enable');
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: HELPER });
  await page.send('Emulation.setDeviceMetricsOverride', mobile
    ? { width: 375, height: 812, deviceScaleFactor: 1, mobile: true }
    : { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  try { await page.send('Emulation.setFocusEmulationEnabled', { enabled: true }); } catch { /* optional */ }
  try { await page.send('Emulation.setUserAgentOverride', { userAgent: chromeUA, acceptLanguage: 'en-US,en' }); } catch { /* optional */ }
  if (reducedMotion) {
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  }
  return page;
}

const langReady = (page, lang) => page.waitFor(`html lang=${lang}`, (l) =>
  document.documentElement.lang === l && document.querySelector(`[data-testid="lang-${l}"]`).getAttribute('aria-pressed') === 'true', [lang]);

async function openLang(page, lang) {
  await page.goto(`${BASE}/?lang=${lang}`);
  await langReady(page, lang);
  await sleep(150);
}

const loadDicts = async () => {
  const out = {};
  for (const l of ['kk', 'ru', 'en']) {
    out[l] = await (await fetch(new URL('i18n/' + l + '.json', document.baseURI))).json();
  }
  return out;
};

const mkT = (page) => ({
  page,
  checks: [],
  check(name, ok, detail = '') { this.checks.push({ name, ok: !!ok, detail: String(detail) }); return !!ok; },
});

// ---------------------------------------------------------------- tests
const tests = [
  {
    id: 'B-01', ac: 'AC-01', category: 'functional',
    expected: 'lang-kk, lang-ru and lang-en buttons exist and are visible at 1280x800',
    async run(t) {
      const { page } = t;
      await page.goto(`${BASE}/`);
      for (const l of LANGS) {
        const r = await page.eval((id) => {
          const el = document.querySelector(`[data-testid="${id}"]`);
          return { exists: !!el, visible: window.__vis(el) };
        }, `lang-${l}`);
        t.check(`lang-${l}`, r.exists && r.visible, `exists=${r.exists} visible=${r.visible}`);
      }
    },
  },
  {
    id: 'B-02', ac: 'AC-02', category: 'functional',
    expected: 'clicking kk/ru/en sets html lang, title and intro text from the dictionary, only the active button has aria-pressed=true, no raw keys visible',
    async run(t) {
      const { page } = t;
      await page.goto(`${BASE}/`);
      await langReady(page, 'en');
      await sleep(150);
      const dicts = await page.eval(loadDicts);
      const keys = Object.keys(dicts.en);
      const snaps = {};
      for (const l of ['kk', 'ru', 'en']) {
        await page.click(`[data-testid="lang-${l}"]`);
        await langReady(page, l);
        const s = await page.eval((keyList) => {
          const set = new Set(keyList);
          const raw = [];
          for (const el of document.body.querySelectorAll('*')) {
            if (!window.__vis(el)) continue;
            const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
            if (own && set.has(own)) raw.push(own);
            for (const a of ['aria-label', 'placeholder', 'title']) {
              const v = el.getAttribute(a);
              if (v && set.has(v.trim())) raw.push(`${a}=${v}`);
            }
          }
          if (set.has(document.title.trim())) raw.push('title=' + document.title);
          const pressed = {};
          document.querySelectorAll('[data-testid^="lang-"]').forEach((b) => { pressed[b.dataset.testid] = b.getAttribute('aria-pressed'); });
          return {
            lang: document.documentElement.lang,
            title: document.title,
            role: document.querySelector('#intro .role').textContent.trim(),
            intro: document.querySelector('#intro [data-i18n="intro_text"]').textContent.trim(),
            pressed, raw,
          };
        }, keys);
        snaps[l] = s;
        const d = dicts[l];
        const dom = await page.eval((dict) => {
          const bad = [];
          let count = 0;
          document.querySelectorAll('[data-i18n]').forEach((n) => {
            count++;
            const k = n.getAttribute('data-i18n');
            if (n.textContent !== dict[k]) bad.push(k);
          });
          document.querySelectorAll('[data-i18n-attr]').forEach((n) => {
            n.getAttribute('data-i18n-attr').split(';').forEach((pair) => {
              const i = pair.indexOf(':');
              if (i < 1) return;
              const a = pair.slice(0, i).trim();
              const k = pair.slice(i + 1).trim();
              count++;
              if (n.getAttribute(a) !== dict[k]) bad.push(`${a}:${k}`);
            });
          });
          const meta = document.querySelector('meta[name="description"]');
          return { bad, count, metaOk: !!meta && meta.getAttribute('content') === dict.meta_desc };
        }, d);
        t.check(`${l}: meta description from dictionary`, dom.metaOk, '');
        t.check(`${l}: every data-i18n / data-i18n-attr node equals the dictionary`, dom.bad.length === 0, dom.bad.length ? dom.bad.slice(0, 8).join(', ') : `${dom.count} nodes ok`);
        t.check(`${l}: html lang`, s.lang === l, s.lang);
        t.check(`${l}: title from dictionary`, s.title === d.meta_title, s.title.slice(0, 40));
        t.check(`${l}: intro text from dictionary`, s.role === d.intro_role && s.intro === d.intro_text, s.role.slice(0, 40));
        const onlyActive = LANGS.every((x) => s.pressed[`lang-${x}`] === (x === l ? 'true' : 'false'));
        t.check(`${l}: aria-pressed only on active`, onlyActive, JSON.stringify(s.pressed));
        t.check(`${l}: no raw keys visible`, s.raw.length === 0, s.raw.join(', ') || 'none');
      }
      t.check('titles differ between languages', new Set(['kk', 'ru'].map((l) => snaps[l].title).concat(snaps.en.title)).size === 3, '');
      t.check('intro text differs between languages', new Set(LANGS.map((l) => snaps[l].intro)).size === 3, '');
    },
  },
  {
    id: 'B-03', ac: 'AC-03', category: 'functional',
    expected: 'after choosing ru and reloading (also with a clean URL) the page is Russian; /?lang=kk opens Kazakh',
    async run(t) {
      const { page } = t;
      await page.goto(`${BASE}/`);
      await langReady(page, 'en');
      await sleep(150);
      await page.click('[data-testid="lang-ru"]');
      await langReady(page, 'ru');
      await page.reload();
      await langReady(page, 'ru');
      t.check('ru after reload', true, `lang=ru, url=${await page.eval(() => location.pathname + location.search)}`);
      await page.goto(`${BASE}/`);
      let ok = true;
      let detail = '';
      try { await langReady(page, 'ru'); detail = 'ru from localStorage on a clean URL'; } catch (e) { ok = false; detail = 'clean URL stayed ' + await page.eval(() => document.documentElement.lang); }
      t.check('ru on clean URL (localStorage)', ok, detail);
      await page.goto(`${BASE}/?lang=kk`);
      try { await langReady(page, 'kk'); t.check('?lang=kk', true, 'lang=kk'); } catch (e) { t.check('?lang=kk', false, await page.eval(() => document.documentElement.lang)); }
    },
  },
  {
    id: 'B-04', ac: 'AC-04', category: 'responsive', mobile: true,
    expected: 'at 375x812 document scrollWidth <= 375 in kk, ru and en',
    async run(t) {
      const { page } = t;
      for (const l of LANGS) {
        await openLang(page, l);
        const r = await page.eval(() => ({ sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, iw: window.innerWidth }));
        t.check(`${l}: scrollWidth`, r.sw <= 375, `scrollWidth=${r.sw}, body=${r.bw}, innerWidth=${r.iw}`);
      }
    },
  },
  {
    id: 'B-05', ac: 'AC-05', category: 'responsive', mobile: true,
    expected: 'menu button visible and nav hidden; click opens nav (aria-expanded=true); clicking a nav link closes it',
    async run(t) {
      const { page } = t;
      await openLang(page, 'en');
      const st = () => page.eval(() => ({
        btn: window.__vis(document.querySelector('[data-testid="menu"]')),
        nav: window.__vis(document.getElementById('site-nav')),
        exp: document.querySelector('[data-testid="menu"]').getAttribute('aria-expanded'),
      }));
      let s = await st();
      t.check('initial: menu visible, nav hidden', s.btn && !s.nav && s.exp === 'false', JSON.stringify(s));
      await page.click('[data-testid="menu"]');
      try { await page.waitFor('menu open', () => document.querySelector('[data-testid="menu"]').getAttribute('aria-expanded') === 'true'); } catch { /* reported below */ }
      s = await st();
      t.check('after click: nav visible, aria-expanded=true', s.nav && s.exp === 'true', JSON.stringify(s));
      await page.click('#site-nav a[href="#education"]');
      try { await page.waitFor('menu closed', () => document.querySelector('[data-testid="menu"]').getAttribute('aria-expanded') === 'false'); } catch { /* reported below */ }
      s = await st();
      t.check('after link click: menu closed', !s.nav && s.exp === 'false', JSON.stringify(s));
      let top = null;
      try {
        top = await page.waitFor('scrolled to education', () => {
          const y = document.getElementById('education').getBoundingClientRect().top;
          return y > -10 && y < 300 ? Math.round(y) : false;
        }, [], 4000);
      } catch { /* reported below */ }
      t.check('page scrolled to #education', top !== null, top === null ? 'section not near top' : `education top=${top}px`);
    },
  },
  {
    id: 'B-06', ac: 'AC-06, AC-07', category: 'content',
    expected: 'education has KBTU and Maximum School; subjects list semester 3, 4 and the in-progress semester; no grade values (kk, ru, en)',
    async run(t) {
      const { page } = t;
      const dicts = (await (async () => { await page.goto(`${BASE}/`); return page.eval(loadDicts); })());
      for (const l of LANGS) {
        await openLang(page, l);
        const r = await page.eval(() => {
          const groups = [...document.querySelectorAll('#subjects [data-group]')];
          return {
            edu: document.getElementById('education').textContent,
            groups: groups.map((g) => ({
              title: g.querySelector('h3 > span:first-child').textContent.trim(),
              progress: !!g.querySelector('.badge-progress'),
              text: g.textContent,
            })),
          };
        });
        t.check(`${l}: education KBTU + Maximum School`, /KBTU/.test(r.edu) && /Maximum School/.test(r.edu), '');
        t.check(`${l}: KBTU dates and school year from dictionary`, r.edu.includes(dicts[l].edu_kbtu_dates) && r.edu.includes(dicts[l].edu_school_note), `${dicts[l].edu_kbtu_dates} | ${dicts[l].edu_school_note}`);
        const [g3, g4, g5] = r.groups;
        t.check(`${l}: three semester groups`, r.groups.length === 3, `${r.groups.length} groups`);
        if (r.groups.length === 3) {
          t.check(`${l}: semester titles 3/4/5`, /3/.test(g3.title) && /4/.test(g4.title) && /5/.test(g5.title) && g3.title === dicts[l].sem3_title && g5.title === dicts[l].sem5_title, `${g3.title} | ${g4.title} | ${g5.title}`);
          t.check(`${l}: only last semester in progress`, !g3.progress && !g4.progress && g5.progress, `progress=${g3.progress}/${g4.progress}/${g5.progress}`);
        }
        // Grade values: literal words "GPA"/"grade", letter grades (A+, B-), x/5 or x/100 scores, or "оценка/баға" next to a value.
        // Plain "оценка"/"бағалау" occur in the machine-learning descriptions and mean "evaluation", so they are not flagged alone.
        const re = /\bGPA\b|\bgrades?\b|\b[A-F][+-](?![+\w])|\b\d(?:[.,]\d+)?\s*\/\s*(?:4|5|100)\b|(?:оценк\p{L}*|бағ\p{L}*)\s*[:\-–]?\s*(?:\d|[A-F][+-]?(?![\p{L}]))/iu;
        const hits = r.groups.map((g) => (g.text.match(re) || [])[0]).filter(Boolean);
        t.check(`${l}: no grade values in semester lists`, hits.length === 0, hits.join(', ') || 'none');
      }
    },
  },
  {
    id: 'B-07', ac: 'AC-08, AC-09', category: 'content',
    expected: 'activities mention ICPC and Decentrathon (5.0, 6.0); every project link is https://github.com/DiasTursynbek/… with rel noopener; Radiogram has no link',
    async run(t) {
      const { page } = t;
      await page.goto(`${BASE}/`);
      const dicts = await page.eval(loadDicts);
      for (const l of LANGS) {
        await openLang(page, l);
        const a = await page.eval(() => document.getElementById('activities').textContent);
        const missing = ['rette', 'tasker', 'activat', 'tutor']
          .flatMap((x) => [`exp_${x}_t`, `exp_${x}_d`])
          .filter((k) => !a.includes(dicts[l][k]));
        t.check(`${l}: four experience titles and dates`, missing.length === 0, missing.length ? `missing ${missing.join(', ')}` : '4 titles + 4 dates');
        t.check(`${l}: ICPC`, /ICPC/.test(a), '');
        t.check(`${l}: Decentrathon 5.0 and 6.0`, /Decentrathon 5\.0/.test(a) && /Decentrathon 6\.0/.test(a), '');
        t.check(`${l}: Tech Orda`, /Tech Orda/.test(a), '');
      }
      const links = await page.eval(() => [...document.querySelectorAll('#projects a[href]')].map((a) => ({
        raw: a.getAttribute('href'), rel: a.getAttribute('rel') || '',
        card: (a.closest('li')?.querySelector('h3')?.textContent || '').trim(),
      })));
      t.check('project links exist', links.length > 0, `${links.length} links`);
      const bad = links.filter((x) => !x.raw.startsWith('https://github.com/DiasTursynbek/') || !/\bnoopener\b/.test(x.rel));
      t.check('all project links https GitHub DiasTursynbek + noopener', bad.length === 0, bad.length ? JSON.stringify(bad) : links.map((x) => x.raw.split('/').pop()).join(', '));
      t.check('Radiogram has no link', !links.some((x) => /Radiogram/i.test(x.card)), '');
    },
  },
  {
    id: 'B-08', ac: 'AC-10, AC-11', category: 'content',
    expected: 'contact has exactly GitHub and LinkedIn links, no "@" or "mailto:"; privacy text mentions localStorage in each language',
    async run(t) {
      const { page } = t;
      for (const l of LANGS) {
        await openLang(page, l);
        const r = await page.eval(() => {
          const c = document.getElementById('contact');
          return {
            links: [...c.querySelectorAll('a[href]')].map((a) => ({ href: a.href, target: a.target })),
            at: c.textContent.includes('@') || c.innerHTML.includes('@'),
            mailto: document.querySelectorAll('a[href^="mailto:"]').length + (c.innerHTML.includes('mailto:') ? 1 : 0),
            tel: document.querySelectorAll('a[href^="tel:"]').length,
            priv: document.getElementById('privacy').textContent,
          };
        });
        if (l === 'en') {
          const hosts = r.links.map((x) => { const u = new URL(x.href); return u.hostname + u.pathname.replace(/\/$/, ''); });
          const gh = r.links.filter((x) => new URL(x.href).hostname === 'github.com');
          const li = r.links.filter((x) => /(^|\.)linkedin\.com$/.test(new URL(x.href).hostname));
          t.check('exactly 2 links: GitHub + LinkedIn', r.links.length === 2 && gh.length === 1 && li.length === 1, hosts.join(', '));
          t.check('links open in a new tab', r.links.every((x) => x.target === '_blank'), '');
        }
        t.check(`${l}: no @, mailto: or tel:`, !r.at && r.mailto === 0 && r.tel === 0, `at=${r.at} mailto=${r.mailto} tel=${r.tel}`);
        t.check(`${l}: privacy mentions localStorage`, /localStorage/i.test(r.priv), '');
      }
    },
  },
  {
    id: 'B-09', ac: 'AC-13, AC-14', category: 'structure',
    expected: 'exactly one element per data-section; charset, viewport, title present; every img has alt',
    async run(t) {
      const { page } = t;
      await page.goto(`${BASE}/`);
      const r = await page.eval((sections) => ({
        counts: Object.fromEntries(sections.map((s) => [s, document.querySelectorAll(`[data-section="${s}"]`).length])),
        charsetMeta: !!document.querySelector('meta[charset]'),
        charset: document.characterSet,
        viewport: !!document.querySelector('meta[name="viewport"]'),
        title: document.title.trim(),
        imgs: document.images.length,
        noAlt: [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).length,
        h1: document.querySelectorAll('h1').length,
      }), SECTIONS);
      const badCounts = Object.entries(r.counts).filter(([, n]) => n !== 1);
      t.check('one element per data-section', badCounts.length === 0, badCounts.length ? JSON.stringify(badCounts) : '8 sections, each once');
      t.check('charset utf-8', r.charsetMeta && /utf-8/i.test(r.charset), `meta=${r.charsetMeta} ${r.charset}`);
      t.check('viewport meta', r.viewport, '');
      t.check('title not empty', r.title.length > 0, r.title.slice(0, 40));
      t.check('every img has alt', r.noAlt === 0, `${r.imgs} img, ${r.noAlt} without alt`);
      t.check('one h1', r.h1 === 1, `${r.h1} h1`);
    },
  },
  {
    id: 'B-10', ac: 'AC-16', category: 'accessibility', mobile: true,
    expected: 'first Tab focuses the skip link; language buttons and menu button are reachable by Tab (tabIndex>=0) with a visible focus style',
    async run(t) {
      const { page } = t;
      await openLang(page, 'en');
      const active = () => page.eval(() => {
        const e = document.activeElement;
        const cs = getComputedStyle(e);
        return {
          tag: e.tagName, id: e.dataset.testid || '', cls: String(e.className), href: e.getAttribute('href') || '', tabIndex: e.tabIndex,
          outline: `${cs.outlineStyle} ${cs.outlineWidth}`, shadow: cs.boxShadow,
          styled: (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none',
        };
      });
      await page.press('Tab', 'Tab', 9);
      const first = await active();
      t.check('first Tab = skip link', first.cls.includes('skip-link'), `${first.tag}.${first.cls} href=${first.href}`);
      t.check('skip link focus style', first.styled, `outline=${first.outline}`);
      const seen = {};
      for (let i = 0; i < 12; i++) {
        await page.press('Tab', 'Tab', 9);
        const a = await active();
        if (a.id) seen[a.id] = a;
      }
      for (const id of ['lang-kk', 'lang-ru', 'lang-en', 'menu']) {
        const a = seen[id];
        t.check(`${id}: focusable + visible focus`, !!a && a.tabIndex >= 0 && a.styled, a ? `tabIndex=${a.tabIndex} outline=${a.outline}` : 'not reached by Tab');
      }
    },
  },
  {
    id: 'B-11', ac: 'AC-18, AC-19', category: 'functional',
    expected: '1 character shows localized validation + aria-invalid (en, ru); "learn" leaves only matching subject cards visible',
    async run(t) {
      const { page } = t;
      await openLang(page, 'en');
      const dicts = await page.eval(loadDicts);
      const msg = () => page.eval(() => ({
        text: document.getElementById('filter-msg').textContent.trim(),
        invalid: document.getElementById('filter-input').getAttribute('aria-invalid'),
      }));
      const submit = (text) => page.typeInto('#filter-input', text).then(() => page.click('#subject-filter button[type="submit"]'));

      await submit('a');
      let m = await msg();
      t.check('en: message for 1 character', m.text === dicts.en.filter_error && m.invalid === 'true', `"${m.text}" aria-invalid=${m.invalid}`);

      await page.click('[data-testid="lang-ru"]');
      await langReady(page, 'ru');
      m = await msg();
      t.check('ru: visible message re-rendered in Russian', m.text === dicts.ru.filter_error, `"${m.text}"`);
      await page.click('#filter-clear');
      await submit('a');
      m = await msg();
      t.check('ru: message for 1 character', m.text === dicts.ru.filter_error && m.invalid === 'true', `"${m.text}" aria-invalid=${m.invalid}`);

      await page.click('[data-testid="lang-en"]');
      await langReady(page, 'en');
      await page.click('#filter-clear');
      await submit('learn');
      await sleep(100);
      const r = await page.eval(() => {
        const cards = [...document.querySelectorAll('[data-subject]')];
        const shown = cards.filter((c) => window.__vis(c));
        return {
          total: cards.length, shown: shown.length,
          allMatch: shown.every((c) => c.textContent.toLowerCase().includes('learn')),
          hiddenMatch: cards.filter((c) => !window.__vis(c) && c.textContent.toLowerCase().includes('learn')).length,
          invalid: document.getElementById('filter-input').getAttribute('aria-invalid'),
        };
      });
      t.check('"learn": only matching cards visible', r.shown > 0 && r.shown < r.total && r.allMatch && r.hiddenMatch === 0, `${r.shown} of ${r.total} visible, allMatch=${r.allMatch}, matchingHidden=${r.hiddenMatch}`);
      t.check('"learn": aria-invalid cleared', r.invalid === null, String(r.invalid));
    },
  },
  {
    id: 'B-12', ac: 'AC-20', category: 'accessibility', reducedMotion: true,
    expected: 'with prefers-reduced-motion: reduce, after scrolling every section has opacity 1, no transition/animation running and no smooth scrolling',
    async run(t) {
      const { page } = t;
      await page.goto(`${BASE}/?lang=en`);
      await langReady(page, 'en');
      const media = await page.eval(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
      t.check('reduced motion emulation active', media, String(media));
      const y = await page.eval(async () => {
        const max = () => document.documentElement.scrollHeight - innerHeight;
        const step = Math.max(200, innerHeight * 0.7);
        let pos = 0;
        while (pos < max()) {
          pos = Math.min(pos + step, max());
          window.scrollTo({ top: pos, behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 120));
        }
        await new Promise((r) => setTimeout(r, 300));
        return Math.round(window.scrollY);
      });
      const r = await page.eval((sections) => ({
        scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
        secs: sections.map((s) => {
          const el = document.querySelector(`[data-section="${s}"]`);
          const cs = getComputedStyle(el);
          return {
            s, opacity: cs.opacity, transform: cs.transform,
            tDur: cs.transitionDuration, anim: cs.animationName,
            running: el.getAnimations().length,
          };
        }),
      }), SECTIONS);
      const bad = r.secs.filter((x) => x.opacity !== '1' || x.running !== 0 || x.anim !== 'none' || !/^(0s)(, 0s)*$/.test(x.tDur));
      t.check('every section opacity 1, no transition/animation', bad.length === 0, bad.length ? JSON.stringify(bad) : `8 sections ok after scrolling to y=${y}`);
      t.check('no smooth scrolling', r.scrollBehavior === 'auto', `scroll-behavior=${r.scrollBehavior}`);
    },
  },
  {
    id: 'B-13', ac: 'extra (visibility)', category: 'robustness',
    expected: 'sections are never at opacity 0 while loading; after 2.5 s (longer than the 1.5 s reveal fallback) without scrolling every data-section has opacity 1, visibility visible and transform none',
    async run(t) {
      const { page } = t;
      await page.goto(`${BASE}/?lang=en`);
      // Before any waiting: sample for ~1 s; no section may ever be fully transparent.
      const early = await page.eval(async (sections) => {
        const minOpacity = Object.fromEntries(sections.map((s) => [s, 1]));
        for (let i = 0; i < 20; i++) {
          for (const s of sections) {
            const el = document.querySelector(`[data-section="${s}"]`);
            minOpacity[s] = Math.min(minOpacity[s], parseFloat(getComputedStyle(el).opacity));
          }
          await new Promise((r) => setTimeout(r, 50));
        }
        return minOpacity;
      }, SECTIONS);
      const hidden = Object.entries(early).filter(([, o]) => o === 0).map(([s]) => s);
      t.check('sections never at opacity 0 before waiting', hidden.length === 0, hidden.length ? `opacity 0: ${hidden.join(', ')}` : '8 sections, min opacity > 0');
      await langReady(page, 'en');
      await sleep(2500); // longer than the 1.5 s reveal fallback and the 0.5 s transition
      const r = await page.eval((sections) => sections.map((s) => {
        const cs = getComputedStyle(document.querySelector(`[data-section="${s}"]`));
        return { s, opacity: cs.opacity, visibility: cs.visibility, transform: cs.transform, scrollY: window.scrollY };
      }), SECTIONS);
      const bad = r.filter((x) => x.opacity !== '1' || x.visibility !== 'visible' || x.transform !== 'none');
      t.check('sections fully shown after 2.5 s without scrolling', bad.length === 0,
        bad.length ? `${bad.length} not fully shown: ${bad.map((x) => `${x.s} opacity=${x.opacity} visibility=${x.visibility} transform=${x.transform}`).join(', ')}` : '8 sections opacity 1, visibility visible, transform none');
    },
  },
  {
    id: 'B-14', ac: 'extra (error handling)', category: 'robustness',
    expected: 'local: status of /does-not-exist is recorded; https: status 404 and the 404 page text',
    async run(t) {
      const { page } = t;
      await page.goto(`${BASE}/does-not-exist`);
      const doc = [...page.responses].reverse().find((x) => x.type === 'Document' && x.url.includes('does-not-exist'));
      const status = doc ? doc.status : null;
      const text = await page.eval(() => document.body ? document.body.innerText.slice(0, 300) : '');
      if (IS_HTTPS) {
        t.check('status 404', status === 404, `status=${status}`);
        t.check('404 page text', /404/.test(text) && /Page not found/i.test(text), text.replace(/\s+/g, ' ').slice(0, 80));
      } else {
        t.check('status recorded (local server)', status !== null, `status=${status}; text="${text.replace(/\s+/g, ' ').slice(0, 60)}"`);
      }
    },
  },
  {
    id: 'B-15', ac: 'AC-21', category: 'deployed',
    expected: 'https only: final URL is https, no request over http (also when starting from the http:// address)',
    skip: () => (IS_HTTPS ? null : 'BASE_URL is not https'),
    async run(t) {
      const { page } = t;
      await page.goto(`${BASE}/`);
      await sleep(1000);
      const finalUrl = await page.eval(() => location.href);
      t.check('final URL is https', finalUrl.startsWith('https://'), finalUrl);
      const http = page.requests.filter((r) => r.url.startsWith('http://') || r.url.startsWith('ws://'));
      t.check('no resource over http', http.length === 0, http.length ? http.map((r) => r.url).join(', ') : `${page.requests.length} requests, all https/data`);
      const mixed = await page.eval(() => performance.getEntriesByType('resource').filter((e) => e.name.startsWith('http://')).map((e) => e.name));
      t.check('no http in resource timing', mixed.length === 0, mixed.join(', ') || 'none');
      const httpStart = BASE.replace(/^https:/, 'http:') + '/';
      try {
        await page.goto(httpStart);
        const u = await page.eval(() => location.href);
        t.check('http:// start redirects to https', u.startsWith('https://'), `${httpStart} -> ${u}`);
      } catch (e) {
        t.check('http:// start redirects to https', false, e.message);
      }
    },
  },
];

// ---------------------------------------------------------------- runner
async function main() {
  if (typeof WebSocket === 'undefined') {
    console.error('Global WebSocket is not available. Use Node 22+, or on Node 20.10+ run: node --experimental-websocket tools/browser-tests.mjs');
    process.exit(1);
  }
  try {
    const r = await fetch(`${BASE}/`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
  } catch (e) {
    console.error(`Cannot reach ${BASE}/ (${e.message}). Start the server first: python3 -m http.server 8080 -d src`);
    process.exit(1);
  }
  fs.mkdirSync(OUT, { recursive: true });

  const chrome = startChrome();
  const results = [];
  let exitCode = 0;
  try {
    const wsUrl = await chrome.wsUrl;
    cdp = await Cdp.connect(wsUrl);
    chromeUA = (await cdp.send('Browser.getVersion')).userAgent.replace('HeadlessChrome', 'Chrome');
    console.log(`BASE_URL=${BASE}  Chrome: ${(await cdp.send('Browser.getVersion')).product}\n`);

    for (const test of tests) {
      const date = new Date().toISOString();
      const skipReason = test.skip ? test.skip() : null;
      if (skipReason) {
        results.push({ id: test.id, ac: test.ac, category: test.category, expected: test.expected, actual: `skipped: ${skipReason}`, result: 'SKIP', date, evidence: null });
        console.log(`${test.id} (${test.ac}) SKIP - ${skipReason}`);
        continue;
      }
      let page = null;
      let t;
      let evidence = null;
      try {
        page = await newPage({ mobile: !!test.mobile, reducedMotion: !!test.reducedMotion });
        t = mkT(page);
        await withTimeout(test.run(t), 90000, test.id);
      } catch (e) {
        t = t || mkT(page);
        t.check('exception', false, e.message);
      }
      if (page) {
        try {
          const file = path.join(OUT, `${test.id}.png`);
          await page.screenshot(file);
          evidence = `docs/evidence/${OUT_NAME}/${test.id}.png`;
        } catch { /* screenshot is best effort */ }
        await page.close();
      }
      const pass = t.checks.length > 0 && t.checks.every((c) => c.ok);
      const actual = t.checks.map((c) => `${c.ok ? 'OK' : 'FAIL'} ${c.name}${c.detail ? ` [${c.detail}]` : ''}`).join('; ');
      results.push({ id: test.id, ac: test.ac, category: test.category, expected: test.expected, actual, result: pass ? 'PASS' : 'FAIL', date, evidence });
      if (!pass) exitCode = 1;
      const shown = pass ? actual : t.checks.filter((c) => !c.ok).map((c) => `${c.name} [${c.detail}]`).join('; ');
      console.log(`${test.id} (${test.ac}) ${pass ? 'PASS' : 'FAIL'} - ${shown.length > 220 ? shown.slice(0, 217) + '...' : shown}`);
    }
  } catch (e) {
    console.error('Fatal error: ' + e.message);
    exitCode = 1;
  } finally {
    try { if (cdp) await withTimeout(cdp.send('Browser.close'), 3000, 'Browser.close'); } catch { /* ignore */ }
    try { cdp?.ws.close(); } catch { /* ignore */ }
    await new Promise((resolve) => {
      if (chrome.proc.exitCode !== null) return resolve();
      const timer = setTimeout(() => { chrome.proc.kill('SIGKILL'); resolve(); }, 3000);
      chrome.proc.once('exit', () => { clearTimeout(timer); resolve(); });
    });
    for (let i = 0; i < 5; i++) {
      try { fs.rmSync(chrome.userDir, { recursive: true, force: true }); break; } catch { await sleep(300); }
    }
  }

  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 2) + '\n');
  const count = (r) => results.filter((x) => x.result === r).length;
  console.log(`\n${count('PASS')} passed, ${count('FAIL')} failed, ${count('SKIP')} skipped. Results: docs/evidence/${OUT_NAME}/results.json`);
  process.exit(exitCode);
}

process.on('SIGINT', () => process.exit(130));
main();
