# Deployment and launch

## Hosting platforms (all must use HTTPS)

| Platform | Used for | HTTPS | Cost |
| --- | --- | --- | --- |
| InfinityFree (free plan, free subdomain on `free.nf`) | the website (`src/` uploaded to `htdocs`) | yes, Let's Encrypt certificate for `*.free.nf`; `.htaccess` redirects `http://` to `https://` | free; nothing was bought |
| GitHub | public source repository and release tag | yes | free |

The InfinityFree account was created with Google sign-in (Google two-factor authentication enabled). No hosting login, password or FTP data is stored in this repository.

## Public URL

https://24b032073.free.nf

## Release tag

`v1.0` in https://github.com/DiasTursynbek/tsis01-24B032073. The full 40-character commit SHA of the tag is given in the submission form.

## Launch date

2 December 2026 (UTC+5): account and subdomain created at about 12:35, files uploaded at 12:45, `.htaccess` updated at 12:52.

Steps (also in `README.md`):

1. Created the free hosting account and the subdomain `24b032073.free.nf`.
2. The first upload through the File Manager put every file into one folder and skipped the hidden `.htaccess`. I zipped `src/` and used "Upload & Unzip" in `htdocs`, so `css/`, `js/`, `i18n/` and `.htaccess` are in place.
3. After seeing the host's 30-day cache header I added the `Cache-Control: no-cache` rule to `.htaccess` and uploaded it again.
4. After the final audit (same day) I uploaded `index.html` and `i18n/*.json` again with the corrected privacy text, which now discloses the host's bot-check cookie; checked live in all three languages (`docs/evidence/runs/redeploy-privacy-check.txt`).
5. Checked the site in Chrome and ran the automated and manual checks below.

## Screenshots

- Local, desktop and mobile × kk/ru/en × light/dark: `docs/evidence/screenshots/` (12 files).
- Deployed site, desktop and mobile × kk/ru/en × light/dark, taken after the subdomain had spread: `docs/evidence/screenshots-deployed/` (12 files).
- Firefox 138 on the deployed site: `docs/evidence/compatibility/`.
- PageSpeed Insights mobile report: `docs/evidence/pagespeed-mobile.png`.
- Every browser test saves a screenshot of what it checked: `docs/evidence/auto/` (local) and `docs/evidence/auto-deployed/` (deployed site).

## Checks on hosted site

| Check | Result | Evidence |
| --- | --- | --- |
| HTTPS and certificate | valid Let's Encrypt certificate for `*.free.nf`; `http://` redirects to `https://`; no resource over http (B-15) | `docs/evidence/deployment-headers.txt`, `runs/deployed-1502-results.json` |
| Security headers (review finding R-14) | CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` present, so the host runs `mod_headers` | `docs/evidence/deployment-headers.txt` |
| Cache | before the fix the host sent `max-age=2592000` (30 days) for the page; after the `.htaccess` rule `no-cache` for html/css/js/json/svg | `docs/evidence/deployment-headers.txt` |
| Files and links | all 10 site files return 200; 11 in-page anchors have targets; 4 GitHub links 200; LinkedIn shows its sign-up wall to logged-out visitors (FAIL, see limitations) | `docs/evidence/runs/link-check-deployed.txt` |
| Custom 404 page | `/does-not-exist` returns status 404 with my page (B-14) | `runs/deployed-1502-results.json` |
| Keyboard | language buttons switch with Enter and Space on the live site | `runs/keyboard-activation-deployed.txt` |
| Browser tests B-01 … B-15 | **15/15 passed at 15:02.** Earlier runs on launch day passed 8–14 of 15; every failure was a host page (bot check, "DNS Resolution Error", "404 Not Found nginx") instead of the site | `runs/deployed-1502-results.json`, `runs/deployed-attempts-2026-12-02.txt`, `auto-deployed/` |
| Repository | public without login, README with deploy steps | `runs/link-check-deployed.txt` |
| PageSpeed Insights (Lighthouse 13.6.0) | mobile and desktop: performance 100, accessibility 100, best practices 100, SEO 100; mobile FCP 1.2 s, LCP 1.2 s, TBT 0 ms, CLS 0, Speed Index 2.8 s (NFR-07 met) | `docs/evidence/pagespeed-mobile.png` |
| Firefox | Firefox 138: language buttons in kk/ru/en and the 375 px layout pass on the live site | `docs/evidence/compatibility/firefox-check.txt` |
| Manual test | a friend on an iPhone 15 Pro (Safari) and a Windows laptop (Chrome): all 9 tasks passed, no remarks | `docs/evidence/manual-test/results.md` |

## Hosting limitations

- **Bot check.** InfinityFree's free plan first answers every new visitor with a JavaScript page (`/aes.js`) that sets a cookie and reloads the same URL. Browsers pass it in a moment, but tools without JavaScript (curl, link checkers, some crawlers) only see that page. My browser tests wait for the redirect.
- **New subdomain spreading.** After creation (about 12:35) some requests reached a host server that did not know the subdomain yet ("DNS Resolution Error", old address 185.27.134.24). The authoritative record is 185.27.134.149 with a 24-hour TTL; my tests ran cleanly from 15:02, but at 15:50 some Google Public DNS caches still answered the old address, so a few visitors may see the host's error page until about 12:40 on 3 December 2026.
- **Default 30-day cache.** Fixed with `.htaccess` (see above).
- **No server-side logic or email on the free plan used.** Not needed: the site is static.
- **LinkedIn link.** LinkedIn hides profiles from logged-out visitors behind a sign-up wall, so that link cannot return the profile to everyone.
- Other limitations of the site itself are listed in `submission.json` (`known_limitations`).
