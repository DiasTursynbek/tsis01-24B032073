---
id: 3
date: 2026-12-02
tool: Claude Code 2.1.322 (Anthropic CLI agent, headless `claude -p`)
model: claude-sonnet-5-5
stage: testing
---
## Prompt summary
Testing: ask for dependency-free test tooling — `tools/check.mjs` (static checks S-01…S-05) and `tools/browser-tests.mjs` (Chrome DevTools Protocol, B-01…B-15 mapped to the acceptance criteria) — without changing `src/`.

Session: claude_code_version: 2.1.322; model: claude-sonnet-5-5; tools available: ['Edit', 'Glob', 'Grep', 'Read', 'Write']; tool calls: Read(AGENTS.md), Read(docs/requirements.csv), Read(docs/03_design.md), Glob(**/*), Read(src/index.html), Read(src/js/main.js), Read(src/css/styles.css), Read(src/i18n/en.json), Read(src/404.html), Read(src/.htaccess), Read(src/favicon.svg), Read(src/i18n/ru.json), Read(src/i18n/kk.json), Glob(**/*), Grep(Testing|^## ), Read(README.md), Write(tools/check.mjs), Write(tools/browser-tests.mjs), Edit(README.md); duration: 280.2 s, turns: 20

## Exact prompt
````text
Read AGENTS.md, docs/requirements.csv, docs/03_design.md and every file in src/ first (this session does not load AGENTS.md automatically).

Task (testing stage): write the automated test tooling for this site. No npm packages — Node 20+ built-ins only (node:fs, node:path, node:child_process, global fetch and global WebSocket). Do not change anything in src/. You cannot run commands; I will run the scripts and report back.

1. tools/check.mjs — static checks on src/ (exit code 1 if any check fails, print one line per check: id, PASS/FAIL, details):
   - S-01 the three dictionaries src/i18n/{kk,ru,en}.json have exactly the same keys and no empty values; every data-i18n / data-i18n-attr key used in index.html exists in en.json.
   - S-02 index.html contains exactly one element for each data-section value (intro, education, subjects, activities, projects, plans, contact, privacy), the buttons data-testid lang-kk/lang-ru/lang-en and menu, <meta charset="utf-8">, a viewport meta and a non-empty <title>; every <img> (if any) has alt.
   - S-03 no "http://" URLs in any file in src/ (except inside the .htaccess RewriteRule pattern if needed), every external <a target="_blank"> has rel containing noopener.
   - S-04 privacy scan of src/ and docs/ (text files only): no e-mail addresses, no phone-number patterns (+7 / 8 7xx …), no files with image extensions .jpg/.jpeg/.png/.webp/.heic in src/, no strings that look like keys/tokens (e.g. "api_key", "secret", "password=", "ghp_", "sk-").
   - S-05 total size of src/ is below 300 KB.
2. tools/browser-tests.mjs — browser tests through the Chrome DevTools Protocol: start Google Chrome headless (path from env CHROME or the default macOS path /Applications/Google Chrome.app/Contents/MacOS/Google Chrome; flags --headless=new --remote-debugging-port=0 --user-data-dir=<temp dir>), read the "DevTools listening on ws://…" line from stderr, connect with WebSocket, create a page target, and drive it with Page/Runtime/Emulation/Input methods. BASE_URL from env (default http://localhost:8080). For every test print id, AC, PASS/FAIL and a short "actual" text, save a screenshot per test into docs/evidence/auto/<test-id>.png, and write all results to docs/evidence/auto/results.json (id, ac, category, expected, actual, result, date, evidence). Exit code 1 if any test fails. Always close Chrome at the end. Tests:
   - B-01 (AC-01) desktop 1280x800: the three language buttons exist and are visible.
   - B-02 (AC-02) click lang-kk, lang-ru, lang-en in turn: <html lang> becomes kk/ru/en, the <title> and the h1-adjacent intro text change, aria-pressed is true only on the active button, and no visible element shows a raw key (no visible text equal to a dictionary key).
   - B-03 (AC-03) choose ru, reload the page: it opens in Russian; also open BASE_URL/?lang=kk and check Kazakh.
   - B-04 (AC-04) 375x812 mobile emulation: document.documentElement.scrollWidth <= 375 in all three languages.
   - B-05 (AC-05) 375x812: the menu button (data-testid="menu") is visible, the nav is hidden; clicking it shows the nav with aria-expanded="true"; clicking a nav link closes the menu.
   - B-06 (AC-06, AC-07) the education section contains "KBTU" and "Maximum School"; the subjects section lists semester 3, semester 4 and the in-progress semester and contains no grade words (GPA, grade, A+, баға, оценка).
   - B-07 (AC-08, AC-09) the activities section mentions ICPC and Decentrathon; every link in projects is https, goes to github.com/DiasTursynbek/… and has rel noopener.
   - B-08 (AC-10, AC-11) contact has exactly the GitHub and LinkedIn links and no "@" or "mailto:"; the privacy section text mentions localStorage/browser storage in each language.
   - B-09 (AC-13, AC-14) exactly one element per data-section value; charset, viewport and title present; every img has alt.
   - B-10 (AC-16) keyboard: the first Tab focuses the skip link; the language buttons and the menu button are focusable (tabIndex >= 0) and show a visible focus style (outline or box-shadow not "none" when focused).
   - B-11 (AC-18, AC-19) subjects filter: submit with 1 character shows a validation message in the current language (check in en and ru) and sets aria-invalid; submit with "learn" leaves only matching subject cards visible.
   - B-12 (AC-20) with prefers-reduced-motion: reduce emulated (Emulation.setEmulatedMedia features), scroll through the page: every section ends with computed opacity 1 and no transition/animation is running on them.
   - B-13 (extra, visibility) without scrolling, every data-section element has computed opacity 1 and visibility visible (content must not be hidden from automated checks or printing).
   - B-14 (extra, error handling) open BASE_URL/does-not-exist: on the local server just record the status; when BASE_URL is https, expect the 404 page text.
   - B-15 (AC-21, extra, deployed) only when BASE_URL starts with https: the final URL is https, and no resource on the page was loaded over http (Network events).
3. Add a short "Testing" paragraph to README.md describing both commands (append, do not rewrite other content).
At the end, list the files you created and any assumption about the site you were unsure of.
````

## Complete response
````markdown
I wrote both scripts and added the Testing paragraph to `README.md`. I haven't run anything, so none of it is tested. `src/` is unchanged.

**Files created or changed**
- `tools/check.mjs` runs the static checks S-01 to S-05.
- `tools/browser-tests.mjs` runs the Chrome tests B-01 to B-15. Each test gets its own browser context, so localStorage never carries over between tests. B-15 is recorded as `SKIP` when `BASE_URL` is not https.
- `README.md` has a new "Testing" section above the closing note; nothing else in it changed.

Both scripts create `docs/evidence/auto/` themselves when they run.

**Running it**
- The global `WebSocket` is only on by default from Node 22. On Node 20 run `node --experimental-websocket tools/browser-tests.mjs`.
- `BASE_URL` must be reachable before you start. The script checks this first and exits with a message if it isn't.

**Where I departed from your spec, and what I assumed about the site**
- **Grade words (B-06):** your literal list would fail on the site's own text. The subjects intro says "Grades are not shown" (`Бағалар…` in Kazakh). The ML descriptions contain `оценка` (ru) and `бағалау` (kk), meaning "evaluation". I check only the semester groups (`[data-group]`), not the intro. I flag GPA, "grade(s)", letter grades like `A+`, scores like `4/5`, and `оценка`/`баға` followed by a value.
- **B-13 will probably fail, and that is a real finding.** `.reveal-ready .reveal:not(.visible)` sets opacity 0 on sections below the fold until they are scrolled into view. I did not touch `src/`.
- **B-03:** the site rewrites the URL to `?lang=ru` after a click. So after the reload I also open a clean `BASE_URL/` to prove localStorage works.
- **B-10 runs at 375 px**, because the menu button is `display:none` on desktop.
- **S-03:** I ignore the `xmlns="http://www.w3.org/2000/svg"` declaration in `favicon.svg`, since it is a namespace identifier and not a request. Otherwise S-03 would always fail.
- **S-04 secret patterns:**
  - A bare `secret`, `password` or `sk-` would match ordinary words like "secrets", "task-" and "risk-". I match assignment-style strings (`api_key=`, `secret:`, `password=`), `ghp_…` and `sk-…` tokens with 20 or more characters, private-key headers and AWS key ids.
  - If `docs/` mentions a real e-mail or phone number, S-04 will report the file and line.
- **B-14 on a local server** only records the status and passes. The 404 text is checked only on https.
- **B-15** also opens the `http://` address and expects a redirect to https, because AC-21 says "http or https".
- **Language and viewport:** I force an English browser language (`acceptLanguage: en-US`) so the default-language tests are repeatable. The mobile tests use `mobile: true` at 375x812.
- **Behaviour assumed from `src/`:** I used the `.badge-progress` class, the `#site-nav` id, `#filter-input`, `#filter-clear` and `#filter-msg`, and the `i18n/<lang>.json` paths relative to the page.
````

## Output used
Both scripts were used as written (commit c8c69a9). Their results are the automated part of `docs/04_testing.md` and `docs/tests.csv`.

## Problems found
- The agent could not run anything; it predicted that B-13 would fail, and it did (5 sections at opacity 0).
- B-14 only records the status on a local server, so it proves nothing about `404.html` before deployment (later review finding R-22).
- S-03 did not reject third-party https resources and S-04 scanned only `src/` and `docs/` (review findings R-03, R-08).
- B-13 as written could be fooled by a fallback timer (R-04).

## Changes made
- I ran the scripts on Node 25 with a local server (`python3 -m http.server 8090 -d src`) and saved the output as run 1.
- I kept B-13's failure as a real defect and fixed the site, not the test (exchange 04).
- The weak checks were strengthened later in exchange 07, with my own corrections to S-04.

## Verification sources
Run 1 output and JSON results: `docs/evidence/runs/run-1-before-debugging.txt`, `run-1-results.json`; screenshots in `docs/evidence/auto/`.
