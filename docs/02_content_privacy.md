# Content, privacy and ethics

Owner: Dias Tursynbek. Every item below was checked against my CV and my own answers; nothing is invented.

## Content inventory (kk, ru, en)

All texts exist in three languages in `src/i18n/kk.json`, `src/i18n/ru.json` and `src/i18n/en.json` (same keys). English is the source text; Russian and Kazakh were drafted with AI help and reviewed by me (Kazakh is my native language, Russian is fluent).

| Section (`data-section`) | Content | Source | Owner | kk | ru | en |
| --- | --- | --- | --- | --- | --- | --- |
| intro | Name, city (Almaty), short bio, focus on AI/ML and full-stack | My CV | Me | ✓ | ✓ | ✓ |
| education | KBTU, BSc Information Systems, Sep 2024 – Jun 2028 (expected), 5th semester; Maximum School, Shymkent, 2024 | CV + my answer | Me | ✓ | ✓ | ✓ |
| subjects | Selected subjects of semesters 3 and 4 and Fall 2026 (in progress), short descriptions, no grades | My KBTU course folders | Me | ✓ | ✓ | ✓ |
| activities | ICPC Kazakhstan Regional 2025 Honorable Mention; Decentrathon 5.0 and 6.0; internships (Rette, Tasker AI, Activat VC); math tutoring; Tech Orda Data Science; skills; languages | CV + my answers | Me | ✓ | ✓ | ✓ |
| projects | Radiogram (text only), Tasker AI matching engine (text only), browser RTS "Villages" (text only), Smart Campus and Student Event Organizer course repositories (links) | CV, my GitHub | Me | ✓ | ✓ | ✓ |
| plans | ML electives (Deep Learning, Computer Vision), Tech Orda until Apr 2027, graduation 2028, AI/ML engineer | My plan | Me | ✓ | ✓ | ✓ |
| contact | GitHub and LinkedIn links | My public profiles | Me | ✓ | ✓ | ✓ |
| privacy | What the site stores (only the language choice in the browser) and what it does not publish | Written by me | Me | ✓ | ✓ | ✓ |
| UI | Navigation labels, buttons, filter placeholder and validation messages, page title and meta description | Written by me | Me | ✓ | ✓ | ✓ |

Media and other external items:

| Item | Source | Owner | Licence |
| --- | --- | --- | --- |
| Photographs | none — the site has no photos | — | — |
| Certificates (ICPC) | not published (only the result is mentioned) | — | — |
| Icons and the "DT" monogram favicon | drawn as inline SVG for this project | Me | MIT (this repository) |
| Fonts | system fonts of the visitor's device; no web fonts downloaded | — | — |
| Company and product names (KBTU, Rette, Radiogram, Tasker AI, Activat VC, ICPC, Decentrathon, Tech Orda) | used as plain text to describe my own education and work | Their owners | names only, no logos |

## Public / private / omitted

| Personal detail | Decision | Reason |
| --- | --- | --- |
| Full name, city (Almaty) | Public | Needed for a personal site; city only |
| University, major, study years, school name and year | Public | Required content; I agreed to publish |
| Subjects (names, short description, status) | Public | Required content |
| Grades / GPA, transcripts, diplomas, certificates as files | Omitted | Forbidden by the brief; not needed |
| Internships, roles and dates, achievements | Public | From my CV, which I already share with employers |
| Internal details of employers' products (code, clients, data) | Omitted | Confidential; only my role and public product names |
| GitHub and LinkedIn profiles | Public | Professional contact method |
| E-mail address, phone number | Omitted | Avoid spam and unnecessary personal data |
| Home address, date of birth, national ID number | Omitted | Private identifiers |
| Student ID (24B032073) | Public only as part of the repository URL `tsis01-24B032073`, which the course requires; the site links to that repository in the footer. It is not shown as text anywhere else | Required by the submission guide; decision recorded after review finding R-01 |
| Photos of me | Omitted | My choice; no authenticated area exists |
| Names or photos of teammates, classmates, students I tutored | Omitted | No permission requested; not needed |

## Permissions

- No information or photo about another person is published. The ICPC team is mentioned only by its name ("Bounty Hunters", KBTU), without members' names.
- Employers are mentioned with my role and dates exactly as in my CV, which I already use publicly (LinkedIn). No internal material is shown.
- Course repositories that are linked are my own public repositories.

## Risk assessment: oversharing, copyright, false claims, bias, account security

| Risk | Likelihood / impact | Control |
| --- | --- | --- |
| Oversharing (contact data, location, grades leaking into the site or Git history) | Medium / high | Contact = GitHub + LinkedIn only; city only; automated scan for e-mail/phone patterns and image files in `src/` before every release; the repository was public from the first commit, so I scanned before every commit. Commit metadata of the first commits contains the e-mail of my Git configuration (not in any file); from the final audit on, commits use the GitHub no-reply address |
| Copyright (photos, icons, fonts, templates) | Low / medium | No photos, own SVG icons, system fonts, no copied templates; `LICENSES.md` lists every item |
| False or inflated claims | Medium / high | Every statement maps to a fact in my CV or my answers; AI-generated text was edited to remove exaggerations ("expert", "leading"); achievements are worded exactly ("Honorable Mention", "participant") |
| Bias or tone in AI-generated text | Medium / medium | AI drafts were rewritten in plain first-person language; Kazakh and Russian translations reviewed by me so they do not sound machine-made or overly formal |
| Account security (GitHub, InfinityFree, e-mail) | Low / high | Two-factor authentication on GitHub (enabled); InfinityFree is accessed only through Google sign-in (no separate hosting password), and the Google account has two-factor authentication enabled; no credentials in the repository, documents or screenshots |
| Third-party tracking | Low / medium | No analytics, external scripts or fonts, and the site sets no cookies; only `localStorage` for the language choice. The free host's bot check sets one technical cookie (`__test`); the privacy section says so in all three languages (found in the final audit, 2 December 2026) |

## Contact method

The contact section shows two professional links that do not expose extra personal data:

- GitHub — https://github.com/DiasTursynbek
- LinkedIn — https://www.linkedin.com/in/dias-tursynbek-0a5185383

Both open in a new tab with `rel="noopener noreferrer"`. No e-mail address, phone number or contact form is published (a form would need a third-party service on InfinityFree's free plan, which adds a privacy risk).
