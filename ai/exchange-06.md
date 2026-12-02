---
id: 6
date: 2026-12-02
tool: Claude Code 2.1.322 (Anthropic CLI agent, headless `claude -p`)
model: claude-sonnet-5-5
stage: review
---
## Prompt summary
Review: a read-only agentic code review of `src/` and `tools/` against the requirements, grader markers, security/privacy, WCAG 2.1 AA and maintainability, with ID, severity, evidence, verification step and fix for each finding, marked confirmed or hypothesis.

Session: claude_code_version: 2.1.322; model: claude-sonnet-5-5; tools available: ['Glob', 'Grep', 'Read']; tool calls: Glob({AGENTS.md,docs/*.csv,docs/02_content_privacy.md,docs/03_design.md,src/**/*,tools/*,.htaccess}), Read(AGENTS.md), Read(docs/requirements.csv), Read(docs/02_content_privacy.md), Read(docs/03_design.md), Read(src/index.html), Read(src/js/main.js), Read(src/css/styles.css), Read(src/404.html), Read(src/.htaccess), Read(src/favicon.svg), Read(src/i18n/en.json), Read(src/i18n/kk.json), Read(src/i18n/ru.json), Read(/Users/diastursynbek/Downloads/5 semester/SOFT - ИСРПО/All/TSIS01/tools/check.mjs), Read(tools/browser-tests.mjs), Read(tools/check.mjs); duration: 191.6 s, turns: 18

## Exact prompt
````text
Read AGENTS.md, docs/requirements.csv, docs/02_content_privacy.md, docs/03_design.md, every file in src/ and the two scripts in tools/ first (this session does not load AGENTS.md automatically). You have read-only tools and cannot run commands.

Act as a read-only agentic code reviewer for this personal website. Review the code against:
1. the requirements and acceptance criteria in docs/requirements.csv (FR, NFR, AC) and the grader rules in AGENTS.md (data-testid markers, data-section blocks, html lang switching, meta tags, alt text, no horizontal scroll at 375 px, HTTPS only),
2. security and privacy (XSS/injection, CSP and .htaccess on InfinityFree, external links, secrets, personal data, third-party resources),
3. accessibility (WCAG 2.1 AA: semantics, headings, landmarks, focus, keyboard, ARIA usage, contrast, reduced motion, language attributes for mixed-language text),
4. maintainability (structure, duplication, content/presentation separation, the test tools themselves — do they really test what they claim?).
For every finding give: ID (R-01, R-02, …), severity (high/medium/low), file and line, evidence quoted from the code, why it matters (which requirement/criterion), a concrete verification step the owner can run, and a minimal suggested fix. Mark each finding as confirmed-by-reading or hypothesis. Do not invent test results. Give at least 8 findings if they exist and say clearly what is already fine.
````

## Complete response
````markdown
# Read-only review: personal website (TSIS #01)

I read AGENTS.md, `docs/requirements.csv`, `docs/02_content_privacy.md`, `docs/03_design.md`, all of `src/` (`index.html`, `404.html`, `.htaccess`, `favicon.svg`, `css/styles.css`, `js/main.js` and the three JSON dictionaries) and both scripts in `tools/`. I could not run anything. Every "verification" step below is for you to run, and I report no test results.

I did not read `docs/tests.csv`, the README, `LICENSES.md`, the diagrams, the git history or the deployed site. Claims about those are marked as hypotheses.

- **Severity:** I found no confirmed high-severity defect. The most serious items are medium.
- **Labels:** *confirmed* means confirmed by reading the code. *hypothesis* means it depends on runtime, hosting or a file I did not read.

## Already fine

- **Grader markers:**
  - Each `data-section` value occurs once (`index.html:53–256`).
  - `data-testid` is set for `lang-kk`, `lang-ru`, `lang-en` and `menu`.
  - charset, viewport, title and meta description are present, there is one `h1`, and there are no `<img>` tags.
- **Language switching:** `root.lang = lang` is set in `main.js:161`. `aria-pressed` follows the active language. The language is chosen from `?lang=`, then localStorage, then the browser language, then English (`main.js:82–96`). Stale fetches are discarded with a token.
- **XSS:**
  - There is no `innerHTML`, `eval` or `document.write`.
  - The `lang` value is allow-listed before it is used in the fetch URL.
  - The filter query is only used with `indexOf`.
- **Links and HTTPS:** every `target="_blank"` link has `rel="noopener noreferrer"`. There are no third-party scripts, fonts or CDNs, and no `http://` in `src/`.
- **Privacy:** no e-mail, phone, photos or grades appear in `src/`, and the contact section has only GitHub and LinkedIn.
- **CSP and redirect:** the CSP in `.htaccess:15` is strict (`script-src 'self'`, `style-src 'self'`, `connect-src 'self'`, `frame-ancestors`). The HTTPS redirect handles the proxy case.
- **Accessibility basics:**
  - There is a skip link and landmarks, and sections are labelled with `aria-labelledby`.
  - The menu button has `aria-expanded` and `aria-controls`, and Escape closes the menu.
  - The filter uses a `<label>` with `aria-invalid`.
  - Colour tokens look well above 4.5:1 and the focus ring is explicit. Touch targets use `--tap: 2.75rem`.
  - `prefers-reduced-motion` and `prefers-color-scheme` are handled.
- **Mobile layout:** `minmax(0,1fr)`, `min-width:0` and `overflow-wrap:anywhere` make 375 px overflow unlikely. This is untested by me.
- **Tests:** the browser tests use an isolated browser context per test, and S-01 checks key parity across the dictionaries.

## Findings

### R-01 · medium · Student ID is published on the site · confirmed
- **Where:** `index.html:270`
- **Evidence:** `<a href="https://github.com/DiasTursynbek/tsis01-24B032073" …>`. `docs/02_content_privacy.md:43` says the Student ID is "Omitted (appears only in the repository name)".
- **Why it matters:** NFR-05, AC-12 and the privacy decision in the docs. The footer link puts the ID in the public HTML. `priv_3` also does not list it among the things not published.
- **Verify:** run `grep -rn "24B032073" src/`.
- **Fix:** drop the footer link, or deliberately accept it and change the doc table and `priv_3` to say so.

### R-02 · medium · Applied filter is not re-applied when the language changes · confirmed
- **Where:** `main.js:157–167` and `242–256`
- **Evidence:** `setLanguage` calls `applyDictionary` and `renderFilterMessages`. It never calls `applyFilter`.
- **Why it matters:** AC-19 ("only matching subjects stay visible") and AC-02. Filter "learn" in English, then switch to Russian. The input still says "learn", but the cards hidden by the old English match stay hidden, and the visible Russian cards don't contain "learn".
- **Verify:** filter "learn" in EN, click РУС, and look at which cards are shown.
- **Fix:** clear the filter on language change (`applyFilter(''); input.value=''`), or re-run `applyFilter(input.value.trim())` when the query is valid.

### R-03 · medium · `tools/check.mjs` S-03 and B-15 never reject third-party https resources · confirmed
- **Where:** `check.mjs:113–141`, `browser-tests.mjs:666`
- **Evidence:** the scan only searches for `http://`. B-15 only asserts "no resource over http".
- **Why it matters:** NFR-06 and AGENTS.md forbid CDNs and trackers. A `<script src="https://cdn…">` or `@import url(https://fonts…)` would pass both tools. A protocol-relative `//cdn…` URL would also pass.
- **Verify:** temporarily add `<script src="https://example.com/x.js" defer></script>` and run `node tools/check.mjs`. I expect it to pass, but have not run it.
- **Fix:**
  - In S-03, flag any `src|href|url(|@import` whose host is not same-origin and not on the approved GitHub/LinkedIn anchor list.
  - In B-15, assert that every entry in `page.requests` is same-origin or `data:`.

### R-04 · medium · B-13 can no longer detect the failure it was written for · confirmed
- **Where:** `browser-tests.mjs:624–637`, `styles.css:392–393`
- **Evidence:** B-13 asserts `opacity === '1'`. Commit f6bb0c0 changed the reveal to transform only (`transform: translateY(14px)`), so opacity is always 1. The test also sleeps 1500 ms, which equals `REVEAL_FALLBACK_MS = 1500` (`main.js:18`).
- **Why it matters:** the test passes by construction and can miss a hidden or offset section. It also races the fallback timer, so a flaky pass or fail is possible.
- **Verify:** in DevTools add `opacity:0` to `.reveal:not(.visible)`. B-13 would still pass for sections that are already visible.
- **Fix:** assert `transform === 'none'` and the bounding rect inside the viewport, after a wait comfortably longer than 1500 ms. Also assert the fallback by disabling `IntersectionObserver`.

### R-05 · medium · B-02 does not check the meta description or translated text coverage · confirmed
- **Where:** `browser-tests.mjs:285–333`
- **Evidence:** it checks `lang`, `title`, one intro paragraph, `aria-pressed` and raw keys. It never reads `meta[name=description]`, navigation labels or other sections.
- **Why it matters:** AC-02 and FR-02 list the meta description, navigation, buttons and section text. A typo'd `data-i18n` key is caught by S-01, but a node that silently keeps English in kk/ru is not.
- **Verify:** break `meta_desc` in `kk.json` by removing it from the `data-i18n-attr`. B-02 should still pass.
- **Fix:** for each language, iterate every `[data-i18n]` and `[data-i18n-attr]` node and assert it equals the dictionary value. Also assert the meta description.

### R-06 · medium · Several acceptance criteria are not covered by any script in `tools/` · hypothesis
- **Where:** `browser-tests.mjs` and `check.mjs` as a whole. I did not read `docs/tests.csv`.
- **Evidence:**
  - AC-15 (all links return 200) has no link crawler.
  - AC-16's Enter/Space activation is not exercised.
  - AC-17 (Lighthouse) and NFR-07 are not exercised.
  - NFR-01's "touch targets ≥ 44 px" is not measured.
  - FR-03's "browser language" path is not tested, because the tests emulate `acceptLanguage: 'en-US,en'` at line 237.
- **Why it matters:** the "done" rule in AGENTS.md says both scripts passing is enough, which would overstate coverage.
- **Verify:** check `docs/tests.csv` for manual steps against these AC IDs.
- **Fix:** add the missing tests or label those AC IDs "manual" in `tests.csv`.

### R-07 · medium · Weak assertions for education and activities content · confirmed
- **Where:** `browser-tests.mjs:418` (B-06), `438–444` (B-07)
- **Evidence:**
  - B-06 only tests `/KBTU/` and `/Maximum School/`.
  - B-07 only tests ICPC, Decentrathon 5.0, 6.0 and Tech Orda.
  - Neither checks the dates required by AC-06 and AC-08, or the roles.
  - Rette, Tasker AI, Activat VC and the tutoring role are not checked.
- **Why it matters:** AC-06 and AC-08 explicitly require dates and roles. Someone could delete "Sep 2024 – Jun 2028" or a role and the tests would still pass.
- **Verify:** delete `edu_kbtu_dates` text and run the tests.
- **Fix:** assert the dictionary strings (or regexes for `2024`, `2028`, `Rette`, `Tasker`, `Activat`, `UNT` or the localized equivalents) in each language.

### R-08 · medium · Privacy scan skips files outside `src/` and `docs/`, and image detection is narrow · confirmed
- **Where:** `check.mjs:146–147`, `152`
- **Evidence:**
  - `files = [...walk(SRC), ...walk(DOCS)]` leaves out the root README, `LICENSES.md`, `tools/` and `.git`.
  - `IMG = /\.(jpe?g|png|webp|heic)$/i` misses gif, avif, bmp and tiff, and `data:image` payloads.
  - The phone regex only matches `+7`/`8` numbers.
- **Why it matters:** AC-12 says "repository files". The README and `LICENSES.md` are public.
- **Verify:** put a fake `+1 202 555 0147` in `README.md` and run S-04. I expect no flag, but have not run it.
- **Fix:** walk the whole repo, excluding `.git` and `node_modules`. Add the extra image extensions and a `data:image/` regex. Use a more general international phone pattern.

### R-09 · medium · Focus order differs from visual order on desktop · confirmed
- **Where:** `index.html:18–45`, `styles.css:410–414`
- **Evidence:** the DOM order is brand, `.lang-switch`, menu button, nav. At ≥900 px the CSS sets `.brand{order:1}`, `.site-nav{order:2}`, `.lang-switch{order:3}`.
- **Why it matters:** WCAG 2.4.3 and 1.3.2. Tab goes to the language buttons before the nav links, but the nav is drawn between the brand and the language buttons.
- **Verify:** at 1280 px press Tab repeatedly and watch the focus jump from the brand to the far-right language buttons.
- **Fix:** put the nav before the language group in the DOM. On mobile, restore the order with `order`/grid so it stays brand, language, menu, nav.

### R-10 · medium · The open mobile menu can exceed the viewport height with no scroll · hypothesis
- **Where:** `styles.css:106–112` (sticky header), `258–259`, `277`
- **Evidence:** the nav is eight 44 px rows plus gaps inside a sticky header, with no `max-height` or `overflow-y`.
- **Why it matters:** WCAG 1.4.10 reflow and 2.1.1. My estimate is about 450 px for the header with the menu open. That is more than a 375 px landscape viewport (667×375) or a zoomed layout, so the lower links would be unreachable.
- **Verify:** in DevTools, emulate 667×375 landscape, open the menu, and try to reach "Privacy".
- **Fix:** `.site-nav{max-height:calc(100dvh - 4.5rem);overflow-y:auto}` below 900 px.

### R-11 · low · Mixed-language text has no `lang` attribute · confirmed
- **Where:** `index.html:146`, `212`, `en.json:91`, and `ach_icpc` in kk/ru
- **Evidence:**
  - «Деревни» sits inside English text, and `Villages («Деревни»)` is an `h3`.
  - "Honorable Mention" is in Kazakh and Russian strings.
  - `404.html:6` mixes three languages in one `<title>`.
- **Why it matters:** WCAG 3.1.2 (Language of Parts, AA). Screen readers will mispronounce these passages. `textContent` replacement (`main.js:112`) means inline `<span lang>` cannot live in the dictionary strings.
- **Verify:** check with a screen reader (VoiceOver), or inspect for `lang` on the spans.
- **Fix:** split these into a separate `<span lang="ru" data-i18n="…">` node, or put the title in its own key. Treat tech terms as proper nouns.

### R-12 · low · FR-08 asks for "stack" on every project card, but three cards have none · confirmed
- **Where:** `index.html:211–225`
- **Evidence:** only Radiogram (`:204`) and Tasker AI (`:209`) have a "Stack:" line. Villages, Smart Campus and Student Event Organizer don't. Radiogram's stack "PostgreSQL, CI/CD" is hard-coded in HTML, and CI/CD is a practice rather than a stack.
- **Why it matters:** FR-08, "Project cards with title, description and stack".
- **Verify:** compare each project card against the requirement.
- **Fix:** add a stack line only where it is verified by your CV (otherwise change the requirement wording). Move tech names into data or keep them as proper nouns consistently.

### R-13 · low · Skills list is hard-coded and not traceable to the content inventory · hypothesis
- **Where:** `index.html:178–186`
- **Evidence:** React, Vite, Tailwind CSS, Supabase, GitHub Actions and others appear. `docs/02_content_privacy.md:14` only says "skills" for the activities row. AGENTS.md says "never invent skills".
- **Why it matters:** the "no false claims" risk control in `docs/02`.
- **Verify:** compare each chip against your CV. This is an owner decision.
- **Fix:** list the skill source per chip in `docs/02`, or remove anything you cannot back up.

### R-14 · low · `.htaccess` security headers silently vanish if the modules are unavailable · hypothesis
- **Where:** `.htaccess:2` and `11–16`
- **Evidence:** both blocks are wrapped in `<IfModule …>`, so a missing module makes them no-ops. There is also no `Strict-Transport-Security`, `Permissions-Policy` or compression.
- **Why it matters:** AC-21, NFR-06 and NFR-07. You would not notice if InfinityFree ignores the directives. The docs claim "basic security headers".
- **Verify:** after deploy run `curl -sI https://<site>/ | grep -i -E "content-security|x-content|strict"` and `curl -sI http://<site>/` to see the 301.
- **Fix:** keep the `IfModule` guards but verify with curl and note the result in the docs. Consider adding HSTS, `Permissions-Policy` and `mod_deflate` if supported.

### R-15 · low · Hosting may inject its own scripts, which the CSP would block, and the privacy claim may be too strong · hypothesis
- **Where:** `.htaccess:15`, `en.json:125`
- **Evidence:** `priv_1` says "collects no personal data". Free hosts typically log visitor IPs and may inject a bot challenge or other scripts. I did not check InfinityFree's behaviour.
- **Why it matters:** FR-11, AC-11 and AC-21. A blocked injected script will show up as a CSP error in the console. The host's server logs are also not "no data".
- **Verify:** on the deployed page open DevTools, Network and Console. Check view-source for anything you didn't write. Test `curl -s https://<site>/ | head`.
- **Fix:** reword `priv_1` to "This site does not collect…; the hosting provider may keep standard server logs", if that is true for your host.

### R-16 · low · Scroll-reveal is effectively decorative · confirmed
- **Where:** `main.js:18`, `312`
- **Evidence:** `window.setTimeout(revealAll, REVEAL_FALLBACK_MS)` reveals everything 1.5 s after start.
- **Why it matters:** FR-13 (scroll-reveal animations). Anyone who scrolls after 1.5 s sees every section already shown, so there's no animation. The trade-off is safe for visibility, but it does not match the stated feature.
- **Verify:** load the page, wait 2 s, scroll slowly.
- **Fix:** accept and document it, or run the fallback only for sections that have not intersected after, say, 4 s.

### R-17 · low · Menu link click leaves focus in a hidden element · confirmed
- **Where:** `main.js:204–206`
- **Evidence:** `nav.addEventListener('click', … setOpen(false))` with no focus handling. The clicked link becomes `display:none` below 900 px.
- **Why it matters:** AC-16 and WCAG 2.4.3. A keyboard user loses focus position after choosing a section, and the browser's anchor-jump start point does not always rescue this.
- **Verify:** at 375 px open the menu, Tab to "Education", press Enter, then press Tab and see where focus lands.
- **Fix:** after closing from a link, move focus to the target section heading (with `tabindex="-1"`) or to the menu button.

### R-18 · low · Language buttons use abbreviations as their accessible names · confirmed
- **Where:** `index.html:24–26`
- **Evidence:** `ҚАЗ`, `РУС`, `ENG`. The `lang` attributes are set correctly.
- **Why it matters:** WCAG 2.4.6 and 1.1.1. Screen readers may read them letter by letter.
- **Verify:** use a screen reader on the buttons.
- **Fix:** add `aria-label="Қазақша"`, `"Русский"`, `"English"` on each button (each in its own language, so no translation is needed).

### R-19 · low · Project links and intro links do not announce "opens in a new tab" · confirmed
- **Where:** `index.html:65–66`, `218`, `223`, `270` against the contact links at `245` and `250`
- **Evidence:** the contact links have `sr-only` text from `contact_newtab`. The others open in a new tab with no notice.
- **Why it matters:** consistency, and the AC-10 wording "open in a new tab".
- **Verify:** use a screen reader on the intro and project links.
- **Fix:** add the same `sr-only` span, or drop `target="_blank"` for those.

### R-20 · low · Placeholder contrast may be under 4.5:1 · hypothesis
- **Where:** `index.html:91`, and there is no `::placeholder` rule in `styles.css`
- **Evidence:** the browser default placeholder grey (about #757575) on `--bg` #f4f6fa is roughly 4.4:1, by my estimate.
- **Why it matters:** NFR-04, contrast ≥ 4.5:1 (WCAG 1.4.3).
- **Verify:** inspect the placeholder colour in DevTools, or run Lighthouse and axe in light mode.
- **Fix:** `.filter input::placeholder{color:var(--muted);opacity:1}`.

### R-21 · low · Dead dictionary keys are not detected · confirmed
- **Where:** `check.mjs:78–89`
- **Evidence:** it only checks keys used in HTML that are missing from `en.json`. It does not flag keys in the dictionaries that HTML never references. Your commit message mentions removing unused `nf_*` keys, so that was manual.
- **Why it matters:** NFR-08 and the AGENTS.md maintainability rules. Dead strings pile up in three files.
- **Verify:** add `"zz_unused":"x"` to all three files and run S-01. I expect a pass.
- **Fix:** flag dictionary keys that are neither used in HTML nor in an allow-list (`filter_*`, `notice_error`, `meta_*`). Optionally warn when kk or ru equals en.

### R-22 · low · B-14 is vacuous on the local server, and B-10's focus check cannot tell a custom ring from the default · mixed
- **Where:** `browser-tests.mjs:651–653` (B-14, confirmed), `515–523` (B-10, hypothesis)
- **Evidence:**
  - B-14 locally only checks `status !== null`, so it does not test `404.html` or `.htaccess`.
  - B-10 treats `outlineStyle !== 'none' && width > 0` as "styled". Chrome's default focus ring may also satisfy this, so the test might not prove that `:focus-visible` from `styles.css:89` applies.
- **Why it matters:** the test results for NFR-04 and the 404 handling could look better than they are.
- **Verify:** for B-10, temporarily remove the `:focus-visible` rule and see whether it still passes.
- **Fix:** assert the specific `outline-color`, or width 3px, from the rule. For 404, test the redirect and error page on the deployed HTTPS URL, as B-14 already does.

### R-23 · low · Design and requirement documents disagree on language buttons in the mobile menu · confirmed
- **Where:** AC-01 and AC-05 against `docs/03_design.md:42` and `index.html:23–32`
- **Evidence:** AC-01 and AC-05 say the language buttons are "inside the menu on mobile" and "appear" when the menu is opened. The design and the code keep them in the always-visible header.
- **Why it matters:** the code is arguably better, but a grader who reads the AC literally can mark it as failed.
- **Verify:** compare the wording.
- **Fix:** change the AC wording to "visible in the header on every viewport".

### R-24 · low · Date-dependent copy will go stale · confirmed
- **Where:** `index.html:76`, `121`, `231`, `147` and the matching dictionary keys (`edu_kbtu_status`, `plan_1`)
- **Evidence:** "Currently in the 5th semester", "Fall 2026 … In progress", "next semester", "present".
- **Why it matters:** false claims (`docs/02` risk table). Today is 2026-12-02, so the semester ends soon.
- **Verify:** add a calendar reminder.
- **Fix:** update in January 2027, or word it with dates instead of "currently/next".

## Suggested order of work

1. R-01 (privacy decision).
2. R-02 (a real functional bug).
3. R-03, R-04, R-05, R-07 and R-08 (the tests should prove what they claim).
4. R-09 and R-10 (accessibility, keyboard and mobile).
5. Verify R-14 and R-15 on the deployed site with `curl -I` and the browser console.
6. The low-severity items as time allows.
````

## Output used
24 findings (R-01…R-24). My decision for every finding — accepted, corrected or rejected, with reasons — is in `docs/05_ai_review.md`.

## Problems found
- Some findings were hypotheses that needed checking (R-10 menu height, R-20 contrast, R-13 skills).
- R-13 suggested the skills might be invented; they are all in my CV, so the finding was not supported.
- R-16 suggested removing the reveal fallback, which would risk hidden content again.

## Changes made
No code changes in this exchange (read-only). I verified the key findings myself in Chrome and with grep before deciding.

## Verification sources
`docs/evidence/review-verification.md`: R-01 grep, R-02 filter after language change, R-09 focus order at 1280 px, R-10 menu at 667×375 (header 461 px), R-20 placeholder contrast 4.25:1, R-13 skills against my CV.
