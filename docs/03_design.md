# Design

## Sitemap and wireframes

The site is one page, `src/index.html`, with eight anchored sections (each marked with `data-section`) and a separate `404.html` error page.

- Sitemap: `diagrams/sitemap.mmd` (source) → `diagrams/sitemap.png`
- Desktop wireframe (≥ 1200 px; the two-column grid starts at 900 px): `diagrams/wireframe-desktop.svg` → `diagrams/wireframe-desktop.png`
- Mobile wireframe (375 px): `diagrams/wireframe-mobile.svg` → `diagrams/wireframe-mobile.png`

Desktop (≥ 1200 px): sticky header with name, section navigation and the three language buttons; intro across the full width; education and plans side by side; subjects with the filter; activities, projects and skills in a three-column grid; contact and privacy side by side; footer.
Mobile: header with monogram, language buttons and a menu button (`data-testid="menu"`); all blocks in one column; touch targets of at least 44 px; no horizontal scrolling at 375 px.

## UML diagrams

| Diagram | Kind | Source | Rendered |
| --- | --- | --- | --- |
| Switching the language | UML sequence diagram | `diagrams/sequence-language-switch.mmd` | `diagrams/sequence-language-switch.png` |
| Static site on InfinityFree | Component diagram (Mermaid flowchart) | `diagrams/component-diagram.mmd` | `diagrams/component-diagram.png` |
| Structure of `js/main.js` | UML class diagram (the module's functions grouped by responsibility, with stereotypes) | `diagrams/class-diagram.mmd` | `diagrams/class-diagram.png` |

All are editable Mermaid sources; the PNG files were rendered from them with Mermaid 11.4.1 in a browser.

## Architecture and page structure

A static front-end, no backend and no build step:

| File (in `src/`) | Responsibility |
| --- | --- |
| `index.html` | Semantic structure (`header`, `nav`, `main`, eight `section`s, `footer`); English text is written in the HTML as a fallback; every translatable node has a `data-i18n` key |
| `css/styles.css` | Presentation only: custom properties (colours, spacing), responsive grid, light/dark theme from `prefers-color-scheme`, focus styles, `prefers-reduced-motion` |
| `js/early.js` | Three lines loaded synchronously in `<head>`: adds the `js` class before the first paint, so the mobile menu starts collapsed without a layout shift (found by Lighthouse, CLS 0.463 → 0) |
| `js/main.js` | Behaviour: language controller, mobile menu, subjects filter with localized validation, reveal-on-scroll animations |
| `i18n/kk.json`, `i18n/ru.json`, `i18n/en.json` | All texts per language with identical keys (content separated from presentation) |
| `404.html` | Friendly error page with links back in three languages |
| `favicon.svg` | Own "DT" monogram |
| `.htaccess` | Force HTTPS on InfinityFree, custom 404, basic security headers |

The page is fully readable in English without JavaScript; JavaScript adds language switching and the small interactive features.

## Navigation

- Header navigation with anchor links to the eight sections; the current section is highlighted while scrolling.
- On screens below 1200 px the links collapse behind a menu button (`data-testid="menu"`, `aria-expanded`, `aria-controls`); the language buttons stay visible in the header, so they are reachable on every screen.
- A "Skip to content" link is the first focusable element; the menu closes after a link is chosen and with the Escape key.

## Language switching

- Three buttons with `data-testid="lang-kk"`, `"lang-ru"`, `"lang-en"` and `aria-pressed` for the active one.
- `main.js` loads `i18n/<lang>.json` (same origin, HTTPS), replaces the `textContent` of every `[data-i18n]` element (attributes via `data-i18n-attr`), sets `<html lang>` to `kk`, `ru` or `en`, and updates `<title>`, the meta description and the filter's validation messages.
- Initial language: `?lang=` parameter → saved choice → browser language (`kk`/`ru`) → English.
- If a dictionary cannot be loaded, the current language stays and a short notice appears (graceful failure). See the sequence diagram.

## Storage

- No server-side storage and no database.
- `localStorage` keeps one value: the chosen language (`lang`). The site sets no cookies and collects no analytics or personal data; the only cookie is the host's technical bot-check cookie (`__test`), disclosed in the privacy section.
- Source files are backed up in the public GitHub repository; releases are tagged (`v1.0`).

## Design decisions and trade-offs

| ID | Decision | Alternatives | Why | Trade-off |
| --- | --- | --- | --- | --- |
| D-01 | One page with anchored sections | Separate HTML page per section | One set of grader markers and language buttons; fewer files to translate and upload; fast | A long page; per-section sharing uses anchors; one HTML file grows |
| D-02 | Client-side translation from three JSON dictionaries (English fallback in HTML) | Three copies of the page (`/kk/`, `/ru/`, `/en/`) | Content separated from structure; adding a text means one key in three files; no duplicated HTML | Kazakh and Russian need JavaScript; search engines mostly see English; a short flash of English before the dictionary loads |
| D-03 | Plain CSS with custom properties, no framework, system fonts | Tailwind / Bootstrap from a CDN, Google Fonts | No third-party requests (privacy and HTTPS), small size (< 300 KB), nothing to licence | More hand-written CSS; fewer ready components |
| D-04 | No contact form; GitHub and LinkedIn links only | Form via a third-party mail service | InfinityFree's free plan has no mail; a form would send visitor data to a third party | Visitors need a GitHub or LinkedIn account to write to me |
| D-05 | Reveal animation uses only a small slide-up and a 1.5 s fallback that shows everything | Fade-in from opacity 0 on scroll; no fallback | Content is never hidden from visitors, print, full-page screenshots or the grader's script (bug found by test B-13, fixed in exchange 04) | Visitors who scroll after 1.5 s see no animation; review finding R-16 pointed this out and I kept it |

## Reused components

No third-party code, templates, icon sets, fonts or images are used. Icons and the favicon are inline SVG drawn for this project. Mermaid (MIT) was used only on my computer to render the diagrams; it is not part of the website. Details: `../LICENSES.md`.
