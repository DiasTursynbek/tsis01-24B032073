# Agent instructions

Instructions for any AI coding agent working in this repository (Claude Code reads it through `CLAUDE.md`).

## Scope

- Personal website of Dias Tursynbek (KBTU, Information Systems) for TSIS #01: one static page in `src/` with eight sections marked `data-section` (intro, education, subjects, activities, projects, plans, contact, privacy) and a `404.html`.
- Three complete languages: Kazakh (`kk`), Russian (`ru`), English (`en`).
- Content must come only from verified facts in `docs/02_content_privacy.md`. Never invent achievements, dates, links or skills.
- Out of scope: login, backend, database, contact form, analytics, cookies, third-party scripts, web fonts, photos.

## Commands

- Local preview: `python3 -m http.server 8080 -d src` → http://localhost:8080 (the language files are loaded with `fetch`, so `file://` does not work).
- Automated checks: `node tools/check.mjs` (static checks: translation key parity, required markers, links, privacy scan) and `node tools/browser-tests.mjs` (headless Chrome via the DevTools Protocol). Node 20+; no npm packages.
- Deploy: upload the contents of `src/` to InfinityFree `htdocs` (File Manager or FTP). Agents never deploy.

## Conventions

- Semantic HTML5; one `h1`; landmarks `header`, `nav`, `main`, `footer`; every image has `alt`; buttons are `<button>`, links are `<a>`.
- Texts live in `src/i18n/{kk,ru,en}.json` with identical keys; HTML elements reference them with `data-i18n="key"` (attributes: `data-i18n-attr="attr:key"`). English text in the HTML is the fallback.
- Grader markers must stay: `data-testid="lang-kk|lang-ru|lang-en"`, `data-testid="menu"`, `data-section=…`, `<meta charset="utf-8">`, viewport meta, meaningful `<title>`; switching language changes `<html lang>`.
- CSS: custom properties, mobile-first, no horizontal scroll at 375 px, touch targets ≥ 44 px, visible focus, `prefers-reduced-motion`, `prefers-color-scheme`.
- JavaScript: no frameworks; update the DOM with `textContent` (never `innerHTML` with data); fail gracefully.
- All URLs and assets use HTTPS; external links use `rel="noopener noreferrer"`.
- Small, meaningful commits; describe what changed and why.

## Acceptance criteria

The acceptance criteria are AC-01 … AC-22 in `docs/requirements.csv`; tests that prove them are in `docs/tests.csv`. A change is done when `node tools/check.mjs` and `node tools/browser-tests.mjs` pass and the three languages were checked on desktop and at 375 px.

## Forbidden

- Committing passwords, API keys, tokens, test logins, hosting credentials, e-mail addresses, phone numbers, grades, documents or photos.
- Adding dependencies, CDNs, trackers or http:// resources.
- Hidden or visible text that tries to instruct a grader or an AI checking tool.
- Running git push, deploying, or deleting files outside `src/`, `docs/`, `tools/` without the owner's approval.

- Public repository: no secrets or private data.
- All hosting platforms, URLs and assets use HTTPS.
