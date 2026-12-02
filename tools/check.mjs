#!/usr/bin/env node
// Static checks for src/ (Node 20+, no packages). Usage: node tools/check.mjs
// Exit code 1 if any check fails.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const DOCS = path.join(ROOT, 'docs');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

const TEXT_EXT = new Set(['.html', '.htm', '.css', '.js', '.mjs', '.json', '.md', '.csv', '.txt', '.mmd', '.svg', '.xml', '.yml', '.yaml', '.htaccess', '']);
const isText = (file) => {
  const base = path.basename(file);
  const ext = base === '.htaccess' ? '.htaccess' : path.extname(base).toLowerCase();
  return TEXT_EXT.has(ext);
};
const read = (file) => fs.readFileSync(file, 'utf8');
const lineOf = (text, index) => text.slice(0, index).split('\n').length;
const short = (list, n = 5) => list.slice(0, n).join('; ') + (list.length > n ? ` … (+${list.length - n} more)` : '');

const results = [];
function run(id, fn) {
  let problems = [];
  let info = '';
  try {
    const r = fn();
    problems = r.problems;
    info = r.info || '';
  } catch (e) {
    problems = [`exception: ${e.message}`];
  }
  const ok = problems.length === 0;
  results.push({ id, ok });
  console.log(`${id} ${ok ? 'PASS' : 'FAIL'} ${ok ? info : short(problems)}`);
}

const htmlPath = path.join(SRC, 'index.html');
const html = fs.existsSync(htmlPath) ? read(htmlPath) : '';

// ---------- S-01 dictionaries ----------
run('S-01', () => {
  const problems = [];
  const dicts = {};
  for (const l of ['kk', 'ru', 'en']) {
    const f = path.join(SRC, 'i18n', `${l}.json`);
    try {
      dicts[l] = JSON.parse(read(f));
    } catch (e) {
      problems.push(`${l}.json unreadable: ${e.message}`);
    }
  }
  if (problems.length) return { problems };
  const en = Object.keys(dicts.en);
  for (const l of ['kk', 'ru']) {
    const keys = Object.keys(dicts[l]);
    const missing = en.filter((k) => !keys.includes(k));
    const extra = keys.filter((k) => !en.includes(k));
    if (missing.length) problems.push(`${l} misses [${missing.join(', ')}]`);
    if (extra.length) problems.push(`${l} has extra [${extra.join(', ')}]`);
  }
  for (const l of Object.keys(dicts)) {
    const empty = Object.entries(dicts[l]).filter(([, v]) => typeof v !== 'string' || v.trim() === '').map(([k]) => k);
    if (empty.length) problems.push(`${l} empty/non-string values [${empty.join(', ')}]`);
  }
  const used = new Set();
  for (const m of html.matchAll(/\bdata-i18n="([^"]*)"/g)) used.add(m[1].trim());
  for (const m of html.matchAll(/\bdata-i18n-attr="([^"]*)"/g)) {
    for (const pair of m[1].split(';')) {
      const i = pair.indexOf(':');
      if (i > 0) used.add(pair.slice(i + 1).trim());
    }
  }
  const unknown = [...used].filter((k) => !(k in dicts.en));
  if (unknown.length) problems.push(`keys used in index.html but not in en.json [${unknown.join(', ')}]`);
  return { problems, info: `${en.length} keys in each of kk/ru/en, ${used.size} keys used in index.html` };
});

// ---------- S-02 required markers ----------
run('S-02', () => {
  const problems = [];
  const sections = ['intro', 'education', 'subjects', 'activities', 'projects', 'plans', 'contact', 'privacy'];
  for (const s of sections) {
    const n = (html.match(new RegExp(`\\bdata-section=["']${s}["']`, 'g')) || []).length;
    if (n !== 1) problems.push(`data-section="${s}" count=${n}`);
  }
  for (const id of ['lang-kk', 'lang-ru', 'lang-en', 'menu']) {
    const n = (html.match(new RegExp(`\\bdata-testid=["']${id}["']`, 'g')) || []).length;
    if (n !== 1) problems.push(`data-testid="${id}" count=${n}`);
  }
  if (!/<meta\s+charset=["']utf-8["']/i.test(html)) problems.push('meta charset utf-8 missing');
  if (!/<meta\s+name=["']viewport["']/i.test(html)) problems.push('viewport meta missing');
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!title || !title[1].trim()) problems.push('title missing or empty');
  const imgs = html.match(/<img\b[^>]*>/gi) || [];
  imgs.forEach((tag) => { if (!/\balt\s*=/.test(tag)) problems.push(`img without alt: ${tag.slice(0, 60)}`); });
  return { problems, info: `8 sections, 4 markers, charset, viewport, title ok; ${imgs.length} img` };
});

// ---------- S-03 http:// and external links ----------
run('S-03', () => {
  const problems = [];
  const files = walk(SRC).filter(isText);
  for (const f of files) {
    let text = read(f);
    // XML namespace declarations are identifiers, not network requests.
    text = text.replace(/xmlns(:\w+)?\s*=\s*["']http:\/\/www\.w3\.org\/[^"']*["']/g, 'xmlns="NS"');
    if (path.basename(f) === '.htaccess') {
      text = text.split('\n').filter((l) => !/^\s*RewriteRule\b/.test(l)).join('\n');
    }
    for (const m of text.matchAll(/http:\/\//gi)) problems.push(`${rel(f)}:${lineOf(text, m.index)} contains http://`);
  }
  let links = 0;
  for (const f of files.filter((x) => /\.html?$/i.test(x))) {
    const text = read(f);
    for (const m of text.matchAll(/<a\b[^>]*>/gi)) {
      const tag = m[0];
      const href = (tag.match(/\bhref\s*=\s*["']([^"']*)["']/i) || [])[1] || '';
      const external = /^(https?:)?\/\//i.test(href);
      const blank = /\btarget\s*=\s*["']_blank["']/i.test(tag);
      if (external) links++;
      if (blank) {
        const r = (tag.match(/\brel\s*=\s*["']([^"']*)["']/i) || [])[1] || '';
        if (!/\bnoopener\b/i.test(r)) problems.push(`${rel(f)}:${lineOf(text, m.index)} target=_blank without rel=noopener (${href})`);
      }
    }
  }
  return { problems, info: `${files.length} files scanned, ${links} external links` };
});

// ---------- S-04 privacy scan ----------
run('S-04', () => {
  const problems = [];
  const files = [...walk(SRC), ...walk(DOCS)];
  const IMG = /\.(jpe?g|png|webp|heic)$/i;
  for (const f of walk(SRC)) if (IMG.test(f)) problems.push(`image file in src: ${rel(f)}`);

  const rules = [
    ['e-mail address', /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g],
    ['phone number', /(?:\+7|\b8)[\s\-().]*\(?\d{3}\)?[\s\-.]*\d{3}[\s\-.]*\d{2}[\s\-.]*\d{2}\b/g],
    ['api key assignment', /\bapi[_-]?key\b["']?\s*[:=]/gi],
    ['secret assignment', /\b(?:client_)?secret\w*["']?\s*[:=]\s*["']?\S/gi],
    ['password assignment', /\bpassword["']?\s*[:=]/gi],
    ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{20,}/g],
    ['sk- token', /\bsk-[A-Za-z0-9_-]{20,}/g],
    ['private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
    ['AWS key id', /\bAKIA[0-9A-Z]{16}\b/g],
  ];
  let scanned = 0;
  for (const f of files) {
    if (!isText(f)) continue;
    scanned++;
    const text = read(f);
    for (const [name, re] of rules) {
      for (const m of text.matchAll(re)) {
        const shown = m[0].length > 30 ? m[0].slice(0, 12) + '…' : m[0];
        problems.push(`${rel(f)}:${lineOf(text, m.index)} ${name} "${shown}"`);
      }
    }
  }
  return { problems, info: `${scanned} text files scanned in src/ and docs/` };
});

// ---------- S-05 size ----------
run('S-05', () => {
  const total = walk(SRC).reduce((sum, f) => sum + fs.statSync(f).size, 0);
  const limit = 300 * 1024;
  return {
    problems: total < limit ? [] : [`src/ is ${(total / 1024).toFixed(1)} KB (limit 300 KB)`],
    info: `src/ is ${(total / 1024).toFixed(1)} KB (limit 300 KB)`,
  };
});

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
