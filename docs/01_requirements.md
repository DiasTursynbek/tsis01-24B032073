# Requirements baseline

Owner: Dias Tursynbek (24B032073). Written on 2026-12-02, before any code was generated.
Drafted with an AI assistant (see `ai/exchange-01.md`), then reviewed and edited by me. The full list with stable IDs is in `requirements.csv` (14 FR, 9 NFR, 13 US, 22 AC).

## Target audience

| Group | Goal on the site |
| --- | --- |
| Recruiters and startup founders (internships, AI/ML roles) | In about 30 seconds see skills, experience, achievements, projects and a professional link |
| KBTU instructors and graders | Check the required sections, three languages, grader markers, responsiveness and accessibility |
| Peers, hackathon teammates, Kazakh- and Russian-speaking visitors | Read about me in their own language and find my public repositories |

## User goals

- Switch between Kazakh, Russian and English from anywhere on the site (US-01).
- Use the site comfortably on a phone (US-02) and with a keyboard or screen reader (US-10).
- Understand my education, completed subjects, achievements, experience, projects and plans (US-03 … US-06).
- Reach me through professional links without seeing private data (US-07) and know what happens with their own data (US-08).

## Scope

- One static page (`src/index.html` + CSS + JavaScript) with eight content blocks marked `data-section`: intro, education, subjects, activities, projects, plans, contact, privacy.
- Client-side language switching with one dictionary per language (kk, ru, en) that share the same keys; switching also updates `<html lang>`, `<title>` and the meta description.
- A small subjects filter with localized validation messages; system-based light/dark theme; scroll animations that respect reduced motion.
- No build step, no framework, system fonts. Hosted on an InfinityFree free subdomain over HTTPS; source in this public repository.

## Constraints

- One student, four days (2–6 December 2026), no purchases (hosting, domain or AI subscriptions).
- Only verified facts that I agreed to publish (owner's CV and owner's answers).
- No login, no backend, no database.
- Grader markers from the submission guide (`data-testid="lang-kk|lang-ru|lang-en"`, `data-testid="menu"`, `data-section=…`, `html lang`, meta tags, alt text, no horizontal scroll at 375 px, HTTPS only).

## Risks

| Risk | Mitigation |
| --- | --- |
| Missing or untranslated strings in kk/ru | Key-parity check in the automated tests; I review Kazakh and Russian myself (native / fluent) |
| Machine-translated Kazakh sounds unnatural | Short sentences, my own review of every Kazakh string |
| Accidentally publishing private data (email, phone, photos, grades) | Automated scan of the repository and site for email/phone patterns and person photos; manual checklist |
| Grader cannot find markers on mobile | Language buttons always visible in the header; menu button marked `data-testid="menu"`; tests at 375 px |
| InfinityFree adds scripts/banners or serves http:// | Test the live URL early; force HTTPS; re-run the checks on the hosted site |
| Wording about the internship product may be sensitive | Radiogram is described in text only, without a link |
| Scope creep from animations | Animations are Iteration 2 and optional |

## Exclusions

- Login/authentication, backend, database, message form, analytics, cookies, third-party scripts or web fonts.
- Photos of me or of other people, CV download, grades, phone, email, home address, documents.
- A link to the "Villages" game (no public URL) and any personal data of teammates.

## Requirements summary

Functional: FR-01 eight `data-section` blocks · FR-02 language buttons, `html lang`, title and meta change · FR-03 remembered language and `?lang=` · FR-04 navigation and mobile menu · FR-05 education · FR-06 subjects by semester, no grades · FR-07 activities (achievements, experience, Tech Orda, skills, languages) · FR-08 project cards with approved links only · FR-09 plans · FR-10 GitHub and LinkedIn only · FR-11 privacy statement · FR-12 subjects filter with validation · FR-13 system theme and reduced-motion animations · FR-14 public repo and InfinityFree deploy.

Non-functional: NFR-01 responsive 375–1440 px, 44 px touch targets · NFR-02 usability · NFR-03 accessible structure · NFR-04 keyboard, focus, contrast, Lighthouse accessibility ≥ 95 · NFR-05 privacy · NFR-06 security (HTTPS, no secrets, no third-party scripts, `textContent`) · NFR-07 performance (< 300 KB, Lighthouse performance ≥ 90) · NFR-08 maintainability · NFR-09 UTF-8 and Kazakh letters, current browsers.

User stories with Given/When/Then criteria: US-01 … US-13 → AC-01 … AC-22 (see `requirements.csv`).

## Backlog and iterations

| Order | Item | Requirements | Iteration |
| --- | --- | --- | --- |
| 1 | Repository structure, README, AGENTS.md | FR-14, NFR-08 | 1 |
| 2 | HTML skeleton with eight `data-section` blocks and head metadata | FR-01, NFR-09 | 1 |
| 3 | Language engine with three dictionaries and switcher | FR-02 | 1 |
| 4 | Header navigation and mobile menu | FR-04 | 1 |
| 5 | Content: education, subjects, activities, projects, plans, contact, privacy | FR-05 … FR-11 | 1 |
| 6 | Responsive CSS, privacy and security basics | NFR-01, NFR-03, NFR-05, NFR-06 | 1 |
| 7 | Automated browser tests; first InfinityFree upload | AC-01 … AC-14, AC-21 | 1 |
| 8 | Remembered language and default language | FR-03 | 2 |
| 9 | Accessibility pass: skip link, focus, contrast, Lighthouse | NFR-04, AC-16, AC-17 | 2 |
| 10 | Subjects filter with localized validation | FR-12 | 2 |
| 11 | System theme and reveal animations with reduced motion | FR-13 | 2 |
| 12 | Performance, link crawl, privacy scan, final deploy, manual user test | NFR-07, AC-12, AC-15, AC-22 | 2 |

My edits to the AI draft: Radiogram stays text-only (no link); the theme follows the system setting instead of a toggle; Playwright/axe were replaced by a dependency-free browser test runner (Chrome DevTools Protocol) plus Lighthouse, because the project has no build step and no packages.

### Changes after supervision checkpoints

No teacher supervision checkpoint took place before the deadline (see `08_checkpoints.md`), so the backlog was not changed by a checkpoint. Changes between the iterations are recorded in `08_checkpoints.md` and `07_reflection.md`.
