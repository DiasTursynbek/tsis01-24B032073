# AI workflow and agentic review

## Workflow

All AI work was done with Claude Code (Anthropic's CLI agent) in headless mode (`claude -p`, model `claude-sonnet-5-5`). Every exchange is saved with its exact prompt, complete response, the tool calls the agent made, and my notes in `ai/exchange-01.md` … `ai/exchange-07.md`:

| Exchange | Stage | Tools the agent had | Result |
| --- | --- | --- | --- |
| 01 | Planning | Read | Requirements, user stories, backlog (edited by me) |
| 02 | Implementation | Read, Write, Edit, Glob, Grep | First complete `src/` (saved unchanged in `docs/evidence/first-output/`) |
| 03 | Testing | Read, Write, Edit, Glob, Grep | `tools/check.mjs`, `tools/browser-tests.mjs` |
| 04 | Debugging | Read, Edit, Grep | Fix for hidden sections (failing B-13) |
| 05 | Refactoring | Read, Write, Edit, Glob, Grep | Cleaner CSS/JS, unused keys removed |
| 06 | Review | Read, Glob, Grep (read-only) | 24 findings R-01 … R-24 (table below) |
| 07 | Implementation of review fixes | Read, Write, Edit, Glob, Grep | Accepted fixes in `src/` and `tools/` |

The agent could not run shell commands, git, network requests or deployments in any exchange. I ran every check myself and saved the output in `docs/evidence/runs/`.

## Context given to the agent

- **Instructions:** `AGENTS.md` (scope, commands, conventions, grader markers, forbidden actions). `CLAUDE.md` imports it; because headless sessions do not load it automatically, every prompt told the agent to read it first.
- **Requirements:** `docs/requirements.csv` (FR, NFR, US, AC with stable IDs) and `docs/01_requirements.md`.
- **Content and privacy:** `docs/02_content_privacy.md` — the only facts the agent was allowed to publish. The exact facts were also repeated in the implementation prompt.
- **Design:** `docs/03_design.md` and the wireframes in `docs/diagrams/`.
- **For testing, debugging and review:** the full `src/` and `tools/` files, and the exact failing test output (exchange 04).
- **Not given:** passwords, hosting accounts, personal data beyond the public facts, or access to the live site.

## Review findings

Source: `ai/exchange-06.md`. I checked the key findings myself in Chrome and with grep before deciding (`docs/evidence/review-verification.md`). Fixes were implemented in exchange 07 (commit 8b38efb) unless the table says otherwise.

Summary: 14 accepted, 6 corrected, 4 rejected.

| ID | Suggestion | Decision | Reason | Evidence (commit, file, test) |
| --- | --- | --- | --- | --- |
| R-01 | Student ID is published on the site (footer link) — remove it | corrected | The course requires the repository name `tsis01-24B032073`, so the ID is public anyway; I kept the footer link to the source code and documented the decision instead of hiding it | `docs/02_content_privacy.md` (Student ID row); grep in `review-verification.md` |
| R-02 | The subjects filter is not re-applied when the language changes | accepted | Confirmed in Chrome: after switching to Russian the Russian cards did not match the input "learn" | `src/js/main.js`; browser re-check in `review-verification.md`; 8b38efb |
| R-03 | S-03 never rejects third-party https resources | accepted | A CDN script would have passed the check while breaking NFR-06 | `tools/check.mjs` S-03; mutation A in `docs/evidence/runs/mutation-checks.txt` |
| R-04 | B-13 can no longer detect the failure it was written for (fallback timer hides it) | corrected | Agreed with the problem; kept the wait longer than the fallback and the `transform: none` check, but instead of the bounding-rect and disabled-observer checks I asked for an early opacity sample, which catches the original bug (sections at opacity 0) directly | `tools/browser-tests.mjs` B-13; run 4 |
| R-05 | B-02 does not check the meta description or every translated node | accepted | AC-02 says all visible text changes | `tools/browser-tests.mjs` B-02; run 4 |
| R-06 | Several AC (links 200, Enter/Space, Lighthouse, 44 px targets, browser language) are not covered by scripts | corrected | Not all of them need a script: they are covered in `docs/tests.csv` by manual tests, Lighthouse and the deployed run | `docs/tests.csv`, `docs/04_testing.md` |
| R-07 | Weak assertions for education and activities content | accepted | Tests must prove the exact dates and titles in all three languages | `tools/browser-tests.mjs` B-06, B-07; run 4 |
| R-08 | Privacy scan skips files outside `src/` and `docs/`; image detection is narrow | corrected | Accepted the whole-repo scan; my changes: allow image files only under `docs/evidence/`, `docs/diagrams/` and `submission/`, and skip the checker's own source (it contains the patterns as examples). Later I also required a real value after `password=`/`api_key=`/`secret:` and ignored reserved example numbers, because the AI logs quote these patterns; mutation C proves real leaks are still caught | `tools/check.mjs` S-04; run 4, run 5; mutation C in `mutation-checks.txt` |
| R-09 | Keyboard focus order differs from the visual order on desktop | accepted | Confirmed at 1280 px (WCAG 2.4.3); trade-off with the open mobile menu accepted | `src/index.html`, `src/css/styles.css`; `review-verification.md` |
| R-10 | The open mobile menu can exceed the viewport height with no scroll | accepted | Confirmed at 667×375: header 461 px, last link unreachable | `src/css/styles.css`; re-check: nav bottom 371 px, scrollable |
| R-11 | Mixed-language text has no `lang` attribute | corrected | Only the Russian game title «Деревни» needed it: wrapped in `<span lang="ru">` in the heading; the English sentence no longer contains the Russian word | `src/index.html`, `src/i18n/en.json`; 8b38efb |
| R-12 | FR-08 asks for "stack" on every card, but three cards have none | corrected | I changed the requirement, not the site: stack is shown only where it is verified (I will not invent stacks) | `docs/requirements.csv` FR-08 |
| R-13 | Skills list may not be traceable to verified facts | rejected | Every skill chip is listed in my CV; the finding was not supported | `review-verification.md` (R-13) |
| R-14 | `.htaccess` headers silently disappear if the modules are missing | accepted | Must be checked on InfinityFree with `curl -I` after deployment | `docs/06_deployment.md` (result recorded there) |
| R-15 | Hosting may keep logs or inject scripts; "collects no personal data" is too strong | accepted | The privacy text now says the site collects nothing and the host may keep standard server logs | `src/i18n/*.json` `priv_1`; 8b38efb |
| R-16 | Scroll-reveal is effectively decorative because of the 1.5 s fallback; shorten or remove the fallback | rejected | Visibility of content matters more than the animation (the grader and print must always see everything); the trade-off is documented | `docs/03_design.md`, exchange 04 |
| R-17 | After a menu link is chosen, focus stays in the hidden menu | accepted | Keyboard users lose their place | `src/js/main.js`; 8b38efb |
| R-18 | Language buttons use abbreviations as accessible names | accepted | Screen readers read "ҚАЗ/РУС/ENG" letter by letter | `src/index.html` (aria-label Қазақша/Русский/English, `lang`); re-check in `review-verification.md` |
| R-19 | Intro, project and footer links do not announce "opens in a new tab" | accepted | Fixed by me without AI: reused the existing hidden `contact_newtab` text on all external links | `src/index.html`; `docs/evidence/runs/run-5-after-R19-and-checker-fix.txt` (5/5, 14/14) |
| R-20 | Placeholder contrast may be under 4.5:1 | accepted | Measured 4.25:1 in the light theme | `src/css/styles.css`; re-check 7.15:1 |
| R-21 | Dead dictionary keys are not detected | accepted | Unused keys would hide missing translations | `tools/check.mjs` S-01; mutation B in `mutation-checks.txt` |
| R-22 | B-14 is vacuous locally; B-10 may not distinguish my focus ring from the default | rejected | B-14 already checks the 404 page on the HTTPS run, and B-10 reports `solid 3px`, which is my rule and not Chrome's default ring | `docs/evidence/runs/run-4-after-review-fixes.txt`; deployed run in `docs/06_deployment.md` |
| R-23 | AC-01/AC-05 say the language buttons are in the mobile menu; the design keeps them in the header | accepted | The code is right, so I changed the AC wording | `docs/requirements.csv` AC-01, AC-05 |
| R-24 | Date-dependent text ("5th semester", "next semester") will go stale | rejected | It is true on the submission date; listed as a known limitation to update in January 2027 | `submission.json` `known_limitations` |
