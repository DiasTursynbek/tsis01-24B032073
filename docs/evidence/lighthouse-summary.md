# Lighthouse and performance — local server, 2026-12-02

Tool: Lighthouse 13.6.0 through Chrome DevTools (navigation mode), Chrome 158, `http://localhost:8090/`.
The full HTML/JSON reports contain base64 screenshots of the page, so they are kept outside the repository; scores and findings are copied here.
This Lighthouse integration does not include the Performance category, so performance was measured with a Chrome performance trace; the Lighthouse Performance score was then measured on the deployed HTTPS site with PageSpeed Insights: 100 on mobile and desktop (`docs/06_deployment.md`, `pagespeed-mobile.png`).

## Run 1 (after review fixes, before my Lighthouse fixes)

| Device | Accessibility | Best practices | SEO | Failed audits |
| --- | --- | --- | --- | --- |
| Desktop | 100 | 100 | 100 | `label-content-name-mismatch`: brand link and the three language buttons — visible text (DT, ҚАЗ, РУС, ENG) not contained in `aria-label` (WCAG 2.5.3 Label in Name; introduced by the R-18 fix) |
| Mobile | 100 | 100 | 100 | same as desktop |

Fix (by me): `aria-label` now starts with the visible text — "DT Dias Tursynbek — …", "ҚАЗ — Қазақша", "РУС — Русский", "ENG — English".

## Run 2 (after the label fix and the header breakpoint change)

| Device | Accessibility | Best practices | SEO | Failed audits |
| --- | --- | --- | --- | --- |
| Desktop | 100 | 100 | 100 | none (55/55 passed) |
| Mobile | 100 | 100 | 100 | `cumulative-layout-shift` 0.463 |

Cause: `main.js` is loaded with `defer`; on a throttled connection the page was painted before the `js` class existed, so the full mobile navigation list was visible and then collapsed, pushing the content up.
Fix (by me): a 3-line synchronous `js/early.js` in `<head>` adds the `js` class before the first paint (same origin, allowed by the CSP).

## Run 3 (final)

| Device | Accessibility | Best practices | SEO | CLS | Failed audits |
| --- | --- | --- | --- | --- | --- |
| Mobile (twice) | 100 | 100 | 100 | 0 | none (55/55) |
| Desktop | 100 | 100 | 100 | 0 | none (55/55) |
| Mobile, `?lang=kk` | 100 | 100 | 100 | 0 | none (55/55) |
| Mobile, `?lang=ru` | 100 | 100 | 100 | 0 | none (55/55) |

Runs 1–2 and the first lines of run 3 used `?lang=en`; the last two rows cover AC-17 "in each language".

## Performance trace (Chrome DevTools, 375×812 mobile, Slow 4G, CPU ×4, cache disabled)

| Run | LCP | CLS | Notes |
| --- | --- | --- | --- |
| Before `early.js` | 1440 ms | 0.00 | the trace did not catch the shift that Lighthouse caught |
| Final | 1388 ms | 0.00 | LCP element is the intro text; remaining insight: CSS/JS are render-blocking (small files, kept for simplicity) |

Page weight: `src/` is about 80 KB in total (S-05), no images, no web fonts, no third-party requests.
