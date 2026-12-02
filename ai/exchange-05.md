---
id: 5
date: 2026-12-02
tool: Claude Code 2.1.322 (Anthropic CLI agent, headless `claude -p`)
model: claude-sonnet-5-5
stage: refactoring
---
## Prompt summary
Refactoring: improve maintainability without changing behaviour — merge duplicated CSS motion rules and group the stylesheet, decide about the unused `nf_*` keys, split `main.js` into small named functions with named constants, list other duplication.

Session: claude_code_version: 2.1.322; model: claude-sonnet-5-5; tools available: ['Edit', 'Glob', 'Grep', 'Read', 'Write']; tool calls: Read(AGENTS.md), Read(docs/03_design.md), Read(src/index.html), Read(src/404.html), Read(src/js/main.js), Read(src/css/styles.css), Glob(src/i18n/*), Grep(nf_), Read(src/i18n/en.json), Read(src/i18n/kk.json), Read(src/i18n/ru.json), Grep(styles\.css|main\.js|reduce|reveal|getComputedStyle|transform|opacity|transition), Write(src/js/main.js), Write(src/css/styles.css), Edit(src/i18n/en.json), Edit(src/i18n/kk.json), Edit(src/i18n/ru.json); duration: 99.1 s, turns: 18

## Exact prompt
````text
Read AGENTS.md, docs/03_design.md, src/index.html, src/404.html, src/js/main.js, src/css/styles.css and the three files in src/i18n/ first (this session does not load AGENTS.md automatically).

Refactoring task — improve maintainability WITHOUT changing what the visitor sees or how the site behaves. All automated checks (tools/check.mjs: 5 static checks; tools/browser-tests.mjs: 14 browser tests B-01…B-14) currently pass and must keep passing. Problems I noticed:
1. src/css/styles.css contains duplicated prefers-reduced-motion / reveal rules (for example `.reveal-ready .reveal:not(.visible)` is overridden in two separate places) and possibly other repeated declarations — merge duplicates and group the file into clearly commented sections (tokens, base, layout, components, utilities, media queries).
2. The dictionaries contain keys nf_title, nf_text, nf_home that nothing uses (404.html has its own static three-language text). Either remove these unused keys from all three dictionaries, or make 404.html use them — choose the simpler option that keeps 404.html working without JavaScript, and explain the choice.
3. src/js/main.js: make sure each feature (language controller, menu, filter, reveal, active nav) is a small named function with a one-line comment, remove dead code and magic numbers (put them in named constants), and keep `textContent` only. Do not add frameworks or build steps.
4. Any other small duplication you find; list it.
Do not touch tools/ or docs/. Keep every data-testid, data-section, data-i18n key used by the page and every id the tests rely on (#site-nav, #filter-input, #filter-clear, #filter-msg, .badge-progress). You cannot run commands. At the end list every change and its reason.
````

## Complete response
````markdown
I refactored `styles.css`, `main.js` and the three dictionaries. I couldn't run `tools/check.mjs` or `tools/browser-tests.mjs`, so nothing is verified yet. Please run both before committing.

I left `index.html`, `404.html`, `tools/` and `docs/` untouched.

## 1. `src/css/styles.css`
The file is regrouped into six commented sections: tokens, base, layout, components, utilities and media queries. A table of contents and the breakpoints are at the top.

- **Reveal and reduced-motion duplicates:**
  - The reveal rules were split across a base block, a `reduced-motion` block and a `print` block. They now live in one block, `@media screen and (prefers-reduced-motion: no-preference)`, together with `scroll-behavior: smooth`.
  - With reduced motion, and in print, those rules simply don't apply. The result is the same as the old overrides (`transform: none`, `transition: none`), and the two override rules are gone.
  - The `reduce` block now holds only `* { animation: none !important }`. I kept it as a guard even though nothing in the CSS animates. Delete it if you want it gone.
- **Dark-mode colours:** the two separate dark `@media` blocks for the filter error colours are replaced by tokens `--danger` and `--danger-text`, set in the dark token block.
- **Repeated values:** `2.75rem` became `--tap`, `72rem` became `--container`, and `8px` became `--radius-sm`. The computed values are identical.
- **Merged rules:**
  - `.menu-btn` was declared three times (`inline-grid`, then `none`, then `.js` `inline-grid`). It's now one rule plus the `.js` override.
  - `.brand` was declared twice in the desktop block and is now one rule.
- **Removed:** `--header-h`, which was never used.
- **Order:** I kept the cascade order, so `.js .site-nav:not(.open)` is still overridden by the desktop rules.

## 2. Dictionaries: I removed `nf_title`, `nf_text` and `nf_home`
I removed the keys rather than wiring them into `404.html`.
- `404.html` loads no JavaScript. It has to show all three languages at once without a language switch, because a visitor lands there from a broken URL.
- Using the keys would mean adding `main.js`, relative-path handling for `i18n/` and fallback text anyway, and the page would still need the static text.
- Removing the keys is the simpler choice. It also keeps all three files in key parity, which `check.mjs` verifies.

## 3. `src/js/main.js`
Every feature is a small named function with a one-line comment.

- **Magic numbers moved into constants:**
  - `NOTICE_TIMEOUT_MS` (6000)
  - `FILTER_MIN_CHARS` (2)
  - `WIDE_QUERY` (900 px, with a comment to keep it in sync with the CSS breakpoint)
  - `REDUCED_MOTION_QUERY`
  - `REVEAL_OPTIONS`
  - `REVEAL_FALLBACK_MS` (1500)
  - `ACTIVE_NAV_OPTIONS`
  - `LANG_BUTTON_PREFIX_LENGTH` (replaces the `slice(5)` calls)
  - `DEFAULT_LANG` and `BROWSER_LANGS`
- **Dead code removed:**
  - The `event.target.closest &&` guard is gone, since `closest` is always available.
  - The `onChange` temporary variable is inlined.
  - The module-level element lookups are replaced by `cacheElements()`, called from `start()`.
- **Text output:** the code still uses `textContent` and `setAttribute` only, with no `innerHTML`.
- **No behaviour changes:** language order, URL and storage handling, and the 1.5 s reveal fallback with `beforeprint` are the same.

## 4. Other duplication
- The language-button query and the code-from-`data-testid` parsing appeared three times in JS. They are now `langButtons()` and `buttonLang()`.
- The code that set or cleared the filter's error state was copy-pasted in the submit and clear handlers. It's now `setFilterError()`.
- The menu's `aria-expanded === 'true'` check was repeated and is now `isOpen()`.
- The `.reveal` and `.reveal:not(.visible)` rules are no longer repeated in the `print` block.

Two things I noticed and left alone:
- `index.html` repeats the GitHub and LinkedIn URLs in the intro and the contact section.
- The inline arrow SVG is also repeated. Changing these would mean editing `index.html`, which wasn't in scope.
````

## Output used
All refactoring was used (commit bed0f27): grouped CSS without duplicate reveal rules, removed unused `--header-h`, removed `nf_*` keys (404.html stays JavaScript-free), named constants (`FILTER_MIN_CHARS`, `REVEAL_FALLBACK_MS`, `WIDE_QUERY` …) and helpers (`langButtons()`, `setFilterError()`, `isOpen()`).

## Problems found
- `WIDE_QUERY` (900 px) duplicates the CSS breakpoint; it only adds a comment to keep them in sync.
- It left the repeated GitHub/LinkedIn URLs and the repeated arrow SVG in `index.html` because the HTML was out of scope.

## Changes made
No manual code changes. I accepted leaving the duplicated links in the HTML (a static page without templates; two places are easy to keep in sync).

## Verification sources
Run 3 after refactoring: 5/5 static and 14/14 browser tests — `docs/evidence/runs/run-3-after-refactoring.txt`.
