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

function walk(dir, skip = new Set()) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, skip));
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
  // Keys that main.js reads (meta_*, filter_*, notice_*) are allowed; everything else must be used by index.html.
  const mainJsPath = path.join(SRC, 'js', 'main.js');
  const mainJs = fs.existsSync(mainJsPath) ? read(mainJsPath) : '';
  const ALLOWED_PREFIXES = ['meta_', 'filter_', 'notice_'];
  const unusedKeys = en.filter((k) => !used.has(k)
    && !ALLOWED_PREFIXES.some((p) => k.startsWith(p))
    && !new RegExp(`\\b${k}\\b`).test(mainJs));
  if (unusedKeys.length) problems.push(`dictionary keys used neither by index.html nor by main.js [${unusedKeys.join(', ')}]`);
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
  // Third-party resources: nothing external may be loaded by src/.
  const isExternal = (v) => /^\s*(?:https?:)?\/\//i.test(v);
  const ALLOWED_LINKS = [
    /^https:\/\/github\.com\/DiasTursynbek(?:[/?#]|$)/,
    /^https:\/\/www\.linkedin\.com\/in\/dias-tursynbek-0a5185383(?:[/?#]|$)/,
  ];
  const RESOURCE_TAGS = /<(?:script|link|img|iframe|source|video|audio|embed|object|input|image|use|track)\b[^>]*>/gi;
  const RESOURCE_ATTRS = /\b(?:src|href|srcset|data|poster|xlink:href)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  for (const f of files) {
    const text = read(f);
    const ext = path.extname(f).toLowerCase();
    if (['.html', '.htm', '.svg'].includes(ext)) {
      for (const tm of text.matchAll(RESOURCE_TAGS)) {
        for (const am of tm[0].matchAll(RESOURCE_ATTRS)) {
          const value = am[1] ?? am[2] ?? '';
          const urls = /srcset/i.test(am[0]) ? value.split(',').map((s) => s.trim().split(/\s+/)[0]) : [value];
          for (const u of urls) {
            if (isExternal(u)) problems.push(`${rel(f)}:${lineOf(text, tm.index)} third-party resource ${u}`);
          }
        }
      }
    }
    if (['.html', '.htm', '.svg', '.css'].includes(ext)) {
      for (const m of text.matchAll(/url\(\s*["']?\s*((?:https?:)?\/\/[^)"'\s]*)/gi)) {
        problems.push(`${rel(f)}:${lineOf(text, m.index)} third-party CSS url() ${m[1]}`);
      }
      for (const m of text.matchAll(/@import\s+(?:url\(\s*)?["']?\s*((?:https?:)?\/\/[^)"'\s;]*)/gi)) {
        problems.push(`${rel(f)}:${lineOf(text, m.index)} third-party @import ${m[1]}`);
      }
    }
  }
  let links = 0;
  for (const f of files.filter((x) => /\.html?$/i.test(x))) {
    const text = read(f);
    for (const m of text.matchAll(/<a\b[^>]*>/gi)) {
      const tag = m[0];
      const href = (tag.match(/\bhref\s*=\s*["']([^"']*)["']/i) || [])[1] || '';
      const external = /^(https?:)?\/\//i.test(href);
      if (external && !ALLOWED_LINKS.some((re) => re.test(href))) {
        problems.push(`${rel(f)}:${lineOf(text, m.index)} external link not on the allow-list (${href})`);
      }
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
  // The checker's own source contains the patterns as examples, so it is not scanned for them.
  const files = walk(ROOT, new Set(['.git', 'node_modules'])).filter((f) => rel(f) !== 'tools/check.mjs');
  // svg is allowed (icons). Screenshots generated as test evidence under docs/evidence are not scanned as photos.
  const IMG = /\.(jpe?g|png|webp|heic|heif|gif|avif|bmp|tiff?)$/i;
  for (const f of files) {
    // Owner correction (review R-08): rendered diagrams and test screenshots in docs/ are documentation, not personal photos;
    // any raster image elsewhere (especially src/) is still a failure.
    if (IMG.test(f) && !rel(f).startsWith('docs/evidence/') && !rel(f).startsWith('docs/diagrams/') && !rel(f).startsWith('submission/')) problems.push(`image file: ${rel(f)}`);
  }

  const rules = [
    ['e-mail address', /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g],
    ['phone number', /(?:\+7|\b8)[\s\-().]*\(?\d{3}\)?[\s\-.]*\d{3}[\s\-.]*\d{2}[\s\-.]*\d{2}\b/g],
    // general international formats: +CC or 00CC prefix, or (123) 456-7890
    ['international phone number', /(?<![\w/.])(?:\+|00)\d{1,3}[\s\-().]*\(?\d{2,4}\)?(?:[\s\-.]*\d{2,4}){2,4}(?!\d)/g],
    ['bracketed phone number', /\(\d{3}\)[\s.-]*\d{3}[\s.-]*\d{4}\b/g],
    ['embedded image data', new RegExp('data:' + 'image/[a-z0-9.+-]+[;,]', 'gi')],
    // Owner correction: an assignment is only reported when a value follows (at least 6 characters), so documentation
    // that quotes the pattern itself (e.g. the AI exchange logs: "password=") is not a false positive.
    ['api key assignment', /\bapi[_-]?key\b["']?\s*[:=]\s*["']?[A-Za-z0-9_\-+/.]{6,}/gi],
    ['secret assignment', /\b(?:client_)?secret\w*["']?\s*[:=]\s*["']?[A-Za-z0-9_\-+/.]{6,}/gi],
    ['password assignment', /\bpassword["']?\s*[:=]\s*["']?[^\s"'`,;)]{6,}/gi],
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
        // NANP 555-0100…0199 numbers are reserved for fiction/examples (used as a test example in ai/exchange-06.md).
        // "(123) 456-7890" is the textbook placeholder quoted in ai/exchange-07.md.
        if (name.includes('phone') && (/555[\s\-.]*01\d\d/.test(m[0]) || /123\)?[\s.-]*456[\s.-]*7890/.test(m[0]))) continue;
        const shown = m[0].length > 30 ? m[0].slice(0, 12) + '…' : m[0];
        problems.push(`${rel(f)}:${lineOf(text, m.index)} ${name} "${shown}"`);
      }
    }
  }
  return { problems, info: `${scanned} text files scanned in the whole repository (without .git, node_modules)` };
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
