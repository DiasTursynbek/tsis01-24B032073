# TSIS #01 personal website

## Student

Dias Tursynbek, Student ID 24B032073, KBTU, BSc Information Systems (5th semester), practice group Thu, 14 - 17.
Course: AI-Driven Software Engineering, Teacher-Supervised Individual Study #01.

## Links

- Website (HTTPS): https://24b032073.free.nf
- Repository: https://github.com/DiasTursynbek/tsis01-24B032073
- Release: tag `v1.0`
- Vibe-coding platform: Claude Code (Anthropic CLI agent); every AI exchange is in `ai/`

## Scope

A one-page personal website in Kazakh, Russian and English with eight sections marked `data-section`: intro, education, subjects, activities, projects, plans, contact, privacy, plus a custom `404.html`.

- Static HTML, CSS and vanilla JavaScript; no framework, build step, packages, web fonts or third-party scripts.
- Language buttons (`data-testid="lang-kk|lang-ru|lang-en"`) change all texts, `<html lang>`, the title and the meta description; the choice is remembered in `localStorage` and can be set with `?lang=`.
- Mobile menu (`data-testid="menu"`) below 1200 px, subjects filter with localized validation, system light/dark theme, reduced-motion support.
- No login, backend, database, contact form or analytics, and the site sets no cookies (the host's bot check sets one technical cookie, `__test`, which the privacy section discloses). Contacts are GitHub and LinkedIn only.
- Hosted on an InfinityFree free subdomain over HTTPS. Nothing was bought.

Requirements and acceptance criteria: `docs/requirements.csv` (AC-01 … AC-22). Tests that prove them: `docs/tests.csv`. Conventions for AI agents and contributors: `AGENTS.md`.

## How to run

Local preview (the dictionaries are loaded with `fetch`, so `file://` does not work):

```sh
python3 -m http.server 8080 -d src
# open http://localhost:8080
```

Automated checks (Node 20+, Google Chrome, no npm packages):

```sh
node tools/check.mjs                                           # S-01…S-05: translation keys, markers, links/resources, privacy scan, size
BASE_URL=http://localhost:8080 node tools/browser-tests.mjs     # B-01…B-14 in headless Chrome → docs/evidence/auto/
BASE_URL=https://24b032073.free.nf node tools/browser-tests.mjs # also B-15 (HTTPS) → docs/evidence/auto-deployed/
```

On Node 20 add `--experimental-websocket`; set `CHROME=/path/to/chrome` on other systems.

Deploy steps (InfinityFree):

1. Create a free InfinityFree hosting account with a free subdomain.
2. Open the File Manager, go to `htdocs`, and upload the contents of `src/` with their folders (`css/`, `js/`, `i18n/`) and the hidden `.htaccess` (a zip of `src/` with "Upload & Unzip" keeps the structure).
3. Open the site over `https://`; `.htaccess` redirects `http://` to `https://`, sets the security headers and the custom 404 page.
4. Run the browser tests with the HTTPS `BASE_URL` and record the result in `docs/06_deployment.md`.

## Repository map

| Path | Contents |
| --- | --- |
| `src/` | Website files exactly as uploaded to `htdocs` |
| `docs/01_requirements.md`, `requirements.csv` | Audience, goals, scope, risks, backlog; FR, NFR, US, AC |
| `docs/02_content_privacy.md` | Content inventory, public/private classification, risks |
| `docs/03_design.md`, `docs/diagrams/` | Architecture, decisions, sitemap, wireframes, UML (Mermaid sources + PNG) |
| `docs/04_testing.md`, `tests.csv` | Automated and manual tests, defects, security |
| `docs/05_ai_review.md` | AI workflow, context given to the agent, review decisions |
| `docs/06_deployment.md` | Launch evidence on InfinityFree |
| `docs/07_reflection.md`, `08_checkpoints.md` | Reflection; supervision checkpoints (none were held) |
| `docs/evidence/` | Initial prompt and first output, test runs, screenshots, Lighthouse summary, manual test |
| `ai/exchange-01.md` … `exchange-07.md` | Every AI exchange: exact prompt, complete response, what I used and changed |
| `tools/` | `check.mjs`, `browser-tests.mjs`, `firefox-check.mjs` (tests) and `build-pdfs.py` (builds the two PDFs from the Markdown and CSV files) |
| `submission/` | Report and AI evidence PDFs, source and demo notes, presentation |
| `AGENTS.md`, `CLAUDE.md` | Instructions for AI coding agents |
| `LICENSES.md` | Licences of reused items (none in the website) |

> This repository is public. Never commit passwords, tokens, test logins or private data.
> Every hosting platform and public URL used in this project must work over HTTPS.
