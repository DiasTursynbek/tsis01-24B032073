# Testing, security and quality

All test results are listed in `docs/tests.csv` (one row per acceptance criterion and test, PASS or FAIL only). Every AC-01 … AC-22 has at least one row. Raw outputs are in `docs/evidence/`.

## Automated checks

| Tool | What it checks | How to run | Latest result |
| --- | --- | --- | --- |
| `tools/check.mjs` (no browser) | S-01 the same translation keys in kk/ru/en, none unused; S-02 the eight `data-section` markers, charset, viewport, title, img alt; S-03 every link and resource is local or https, no third-party scripts, external links have `rel="noopener noreferrer"`; S-04 privacy scan of every text file in the repository (emails, phone numbers, secrets, person images); S-05 size of `src/` | `node tools/check.mjs` | 5/5 PASS (run 6) |
| `tools/browser-tests.mjs` (headless Chrome over the DevTools Protocol, no npm packages) | B-01 … B-15: language buttons, full translation of 134 nodes, title and meta description, remembered language, 375 px overflow, mobile menu, content of every section, contacts and privacy, markers, keyboard focus, filter validation, reduced motion, sections never hidden, 404 page, HTTPS only | `BASE_URL=… node tools/browser-tests.mjs` | local: 14 PASS, 1 SKIP (B-15 needs https), run 6; deployed: 15/15 PASS at 15:02 |
| Mutation checks | that the checker really fails: A third-party script (S-03), B unused key (S-01), C fake password, API key and phone number (S-04) | temporary copy of the repository | all three detected (`docs/evidence/runs/mutation-checks.txt`) |
| Lighthouse 13.6 in Chrome DevTools | accessibility, best practices, SEO on desktop and mobile, in en, kk and ru | DevTools | final 100/100/100, 55/55 audits in every run (`docs/evidence/lighthouse-summary.md`) |
| Chrome performance trace | LCP and CLS on a 375 px phone, Slow 4G, CPU ×4 | DevTools | LCP 1388 ms, CLS 0 |
| PageSpeed Insights (Lighthouse 13.6.0) on the live site | performance, accessibility, best practices, SEO; mobile and desktop | pagespeed.web.dev | 100/100/100/100 on mobile and desktop; mobile LCP 1.2 s, TBT 0 ms, CLS 0 (`docs/evidence/pagespeed-mobile.png`) |
| Firefox 138 over WebDriver BiDi (`tools/firefox-check.mjs`) | browser compatibility on the live site: language buttons in kk/ru/en, 375 px layout | `node tools/firefox-check.mjs docs/evidence/compatibility` | 4/4 PASS (`docs/evidence/compatibility/`) |
| Live checks | links and files on the hosted site, LinkedIn and GitHub links, keyboard activation, headers and certificate, public repository | Chrome DevTools, curl, GitHub API without a token | `docs/evidence/runs/link-check-deployed.txt`, `keyboard-activation-deployed.txt`, `deployment-headers.txt` |

The local runs are numbered in `docs/evidence/runs/`: run 1 before debugging (B-13 failed), run 2 after debugging, run 3 after refactoring, run 4 after the review fixes, run 5 after my R-19 fix and checker correction, run 6 after the Lighthouse fixes, run 7 after the final audit (privacy text). Runs 1, 2, 4, 5, 6 and 7 have a `results.json` that stores the expected and actual value of every check, and every browser test saves a screenshot.

**Deployed runs.** On launch day the browser tests against https://24b032073.free.nf passed between 8 and 14 of 15 tests. Every failure was a page served by the host instead of the site: first InfinityFree's JavaScript bot check (I changed the tests to wait for its redirect), then "DNS Resolution Error" and "404 Not Found nginx" pages while the new subdomain was still spreading to the host's servers (the first lookup returned an old address, 185.27.134.24, that does not serve the site). All attempts are listed with their cause in `docs/evidence/runs/deployed-attempts-2026-12-02.txt`. At 15:02, after the subdomain had spread, the full run passed 15/15 against the live site (`docs/evidence/runs/deployed-1502-results.json`, screenshots in `docs/evidence/auto-deployed/`); this is the run used in `tests.csv`.

**Browser compatibility.** Chrome 158 is covered by every automated run, Firefox 138 by `tools/firefox-check.mjs` on the live site, and Safari (WebKit) by the manual test on an iPhone 15 Pro; the keyboard task ran in Chrome on Windows. Desktop Safari was not tested separately.

**Hosting DNS.** At 15:50 every authoritative nameserver answered the new address, but some Google Public DNS caches still held the old one, so a few visitors could see the host's "DNS Resolution Error" page until the 24-hour record expires at about 12:40 on 3 December 2026 (`deployed-attempts-2026-12-02.txt`).

## Manual user testing

The checklist is in `docs/evidence/manual-test/checklist.md`: nine tasks M-01 … M-09 mapped to acceptance criteria, done by one friend (named only "Tester 1") against the deployed HTTPS site, with me sitting next to them as a silent moderator.

Result (2 December 2026, `docs/evidence/manual-test/results.md`, rows T-35 … T-47 in `docs/tests.csv`): the tester used their own iPhone 15 Pro with Safari, and a Windows laptop with Chrome for the keyboard task M-08. All nine tasks passed without help, and the tester had no remarks, so no fix was needed. I did not write down the time of each task; this and the single tester are the limits of this test.

## Defects and corrections

| Defect | Found by | Fix | Re-check |
| --- | --- | --- | --- |
| Five sections stayed at opacity 0 until scrolled into view (reveal animation) | B-13, run 1 | transform-only reveal with a 1.5 s fallback; content never hidden (AI exchange 04, commit f6bb0c0; decision D-05) | B-13 PASS in runs 2–6 |
| AI review findings R-02, R-09, R-10, R-17, R-18, R-20 (filter not re-applied on language change, focus order, mobile menu taller than the screen, focus lost after menu link, abbreviated button names, placeholder contrast 4.25:1) | AI review (exchange 06), confirmed by me in Chrome | exchange 07, commit 8b38efb | `docs/evidence/review-verification.md`, run 4 |
| External links did not announce "opens in a new tab" (R-19) | AI review | fixed by me with the existing hidden text | run 5 |
| Privacy scan flagged the AI logs, which quote patterns such as `password=` and example numbers | S-04, run 5 | rules require a real value after the pattern and ignore reserved example numbers | mutation C still caught a real leak |
| Language button names did not contain the visible text (WCAG 2.5.3), caused by the R-18 fix | Lighthouse run 1 | `aria-label` starts with the visible text | Lighthouse runs 2–3 |
| Mobile layout shift CLS 0.463: full navigation painted before `main.js` collapsed it | Lighthouse run 2 | synchronous `js/early.js` adds the `js` class before the first paint | CLS 0 |
| Russian navigation wrapped at 1280 px, the РУС button broke into two lines | my screenshot check | language buttons never shrink; full header navigation only from 1200 px | screenshots, run 6 |
| First upload put all files in one folder without `.htaccess` | my check of the live site | uploaded a zip and used "Upload & Unzip" | folders and headers present |
| The host told browsers to cache pages for 30 days | live headers | `.htaccess` sends `Cache-Control: no-cache` for html/css/js/json/svg | `docs/evidence/deployment-headers.txt` |
| The privacy section said "sets no cookies", but the host's bot check sets a `__test` cookie | final audit of the repository against my own evidence | privacy text in kk/ru/en now says the site sets none and the host sets one technical cookie; README, design and privacy docs updated | run 7 (5/5, 14/14) |
| LinkedIn shows a sign-up wall to logged-out visitors (status 999) | live link check | cannot be fixed on the site; listed as a known limitation | `link-check-deployed.txt` |

## HTTPS, input validation, secrets, authentication, failure handling, backup

- **HTTPS:** the site is only published at `https://24b032073.free.nf` (Let's Encrypt certificate for `*.free.nf`). `.htaccess` redirects `http://` to `https://`; B-15 confirmed the redirect and that no resource loads over http. All links in the site are https.
- **Security headers:** Content-Security-Policy allows only the site's own files (`default-src 'self'`, no inline scripts, no third-party resources), plus `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`. Verified on the live site (review finding R-14).
- **Input validation:** the only input is the subjects filter. It is validated in the browser (at least 2 characters, a localized message and `aria-invalid`), the text is only compared with card text and is never inserted as HTML; nothing is sent to a server. The `?lang=` parameter is accepted only if it is `kk`, `ru` or `en`.
- **Secrets and private data:** the site has no keys, tokens or accounts. S-04 scans the whole repository on every run; mutation C shows it catches a password, an API key and a phone number. No email, phone, address, grades or photos are published (`docs/02_content_privacy.md`). GitHub and the Google account used to sign in to the hosting both have two-factor authentication enabled; no account details are in the repository.
- **Authentication:** none. The site has no login, backend, database or form that sends data, so there is no session or password to protect.
- **Failure handling:** if a dictionary cannot be loaded, the current text stays on the page (English is already in the HTML) and a short notice says the language could not be loaded; blocked `localStorage` is ignored; without JavaScript the page is readable in English and the menu is expanded. Unknown addresses show the custom `404.html` (B-14 on the live site: status 404).
- **Backup and recovery:** the full source is in the public GitHub repository; `src/` is exactly what is uploaded to `htdocs`, so the site can be restored by uploading `src/` again (deploy steps in `README.md`). The release is tagged `v1.0`.
