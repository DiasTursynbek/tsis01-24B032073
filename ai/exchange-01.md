---
id: 1
date: 2026-12-02
tool: Claude Code 2.1.322 (Anthropic CLI agent, headless `claude -p`)
model: claude-sonnet-5-5
stage: planning
---
## Prompt summary
Planning: give the assistant the TSIS constraints, the grader markers and my verified public facts; ask for audience, scope, risks, exclusions, at least 8 FR / 6 NFR / 6 US with Given-When-Then criteria, a two-iteration backlog and the requirements as CSV.

Session: claude_code_version: 2.1.322; model: claude-sonnet-5-5; tools available: []; tool calls: ; duration: 94.2 s, turns: 1

## Exact prompt
````text
You are helping me (a 3rd-year KBTU Information Systems student) plan TSIS #01: a vibe-coded personal website. Do the planning only — no code yet.

## Assignment constraints (from the course)
- Original personal website about me: education (KBTU, major, previous high school), completed subjects / learning portfolio, hobbies, achievements, extracurricular activities, projects (links only when safe), future plans, contact/professional links and a short privacy statement.
- Must support Kazakh, Russian and English completely (content, navigation, buttons, validation messages, page metadata); switching language from every main page; correct <html lang> and UTF-8.
- Fully usable on desktop and mobile; no horizontal scrolling at 375 px; accessible navigation, meaningful titles, alt text.
- Hosting: InfinityFree free subdomain over HTTPS, uploaded via File Manager/FTP; static files (HTML/CSS/JS; PHP allowed but not needed). No purchases.
- Public GitHub repository; no secrets, phone, address, grades, documents or private photos. Authentication is optional — I will NOT implement login.
- Automated grader markers: buttons data-testid="lang-kk|lang-ru|lang-en" on every main page (data-testid="menu" on a mobile menu button if they are hidden there); switching changes <html lang>; content blocks marked data-section = intro, education, subjects, activities, projects, plans, contact, privacy; meta charset utf-8, viewport meta, meaningful <title>; every image has alt; no broken links or http:// assets.
- Engineering evidence: requirements with stable IDs (FR-xx, NFR-xx, US-xx, AC-xx), a prioritized backlog with at least two iterations, tests that trace to every AC.

## Verified facts I am willing to publish
(see the facts block below — use only these facts; do not invent anything)
<facts>
# Verified facts about the site owner (public-safe; source: owner's CV + owner's answers)
- Name: Dias Tursynbek. City: Almaty, Kazakhstan (city only).
- Education: Kazakh-British Technical University (KBTU), Bachelor of Science in Information Systems, Sep 2024 – Jun 2028 (expected); now in the 5th semester (3rd year).
- Previous high school: Maximum School, Shymkent, graduated 2024.
- Completed KBTU subjects (selected): Semester 3 (Fall 2025): Algorithms and Data Structures (C++), Databases, Statistics, Russian Language. Semester 4 (Spring 2026): Introduction to Machine Learning, IT Infrastructure and Computer Networks, Object-Oriented Programming (Java; team final project "University Research System"), Web Development, Kazakh Language. In progress (Fall 2026): AI-Driven Software Engineering, Machine Learning, Fundamentals of Business for Information Systems, Cyber Security, Business English.
- Achievements: Honorable Mention, ICPC Kazakhstan Regional Contest 2025 (team "Bounty Hunters", KBTU), Nov 2025. Participant, Decentrathon 5.0 (AI inDrive track), Apr 2026. Participant, Decentrathon 6.0 (Soup Kernel Challenge), Oct 2026.
- Experience: Software Engineer Intern at Rette (Sep 2026 – present): full-stack work on Radiogram (ai.radiogram.kz), an AI dictation platform for radiologists (web redesign, mobile version, Kazakh interface, real-time voice dictation, clinic organizations with PostgreSQL RLS, security hardening, CI/CD). AI Lead (part-time) at Tasker AI (May–Jun 2026, Startup Garage): LLM agents, matching engine (Python, FastAPI, NATS JetStream), AI price estimation. AI Engineer Intern at Activat VC (Feb–Mar 2026): AI-agent Telegram bots, OCR pipelines; letter of recommendation. Mathematics tutor for UNT (Mar–Jun 2026).
- Extracurricular / interests (owner chose): olympiads and hackathons; own games and side projects (e.g. a browser real-time strategy game "Villages" made to play with friends). Also: Tech Orda Data Science course (Oct 2026 – Apr 2027).
- Skills: Python, TypeScript, JavaScript, C++, SQL; React, Vite, Tailwind CSS; FastAPI, Supabase, PostgreSQL; LLM agents, prompt engineering; GitHub Actions.
- Languages: Kazakh (native), Russian (fluent), English (intermediate).
- Future plans: deepen machine learning (Deep Learning and Computer Vision electives planned for the next semester), finish the Tech Orda Data Science course (Apr 2027), graduate in 2028 and work as an AI / ML engineer building useful AI products.
- Public links: GitHub https://github.com/DiasTursynbek , LinkedIn https://www.linkedin.com/in/dias-tursynbek-0a5185383 . Public course repositories: smart-campus-practice13, student-event-organizer-a6.
- NOT to publish: phone, email, home address, grades, documents, photos of the owner or of other people.
</facts>

## What I need from you
1. Target audience (2–3 groups) and their goals.
2. Scope, constraints, risks (with mitigations) and explicit exclusions.
3. At least 8 functional requirements and at least 6 non-functional requirements covering responsiveness, usability, accessibility, privacy, security, performance and maintainability.
4. At least 6 user stories, each with one or more Given/When/Then acceptance criteria.
5. A small prioritized backlog split into two iterations (Iteration 1 = working trilingual MVP; Iteration 2 = quality, accessibility, animations, deployment hardening).
6. Output the requirements also as CSV rows with exactly this header: id,type,parent,text,priority,iteration  (type is FR, NFR, US or AC; parent of a US is the FR it serves, parent of an AC is its US; priority high/medium/low; iteration 1 or 2). Quote fields that contain commas.
Keep it concise and realistic for one student and four days.
````

## Complete response
````markdown
# TSIS #01 Plan: Dias Tursynbek's personal website

Planning only, no code. The plan uses only the facts block.

## 1. Target audience

| Group | Goal |
|---|---|
| **Recruiters and startup founders** (internships, AI/ML roles) | Within about 30 seconds, see skills, experience, achievements, projects and a professional link (GitHub or LinkedIn). |
| **KBTU instructors and graders** | Check that the assignment is met: required sections, 3 languages, markers, responsiveness, accessibility, engineering evidence. |
| **Peers, hackathon teammates, Kazakh/Russian-speaking visitors** | Read about me in their own language and find my public repositories. |

## 2. Scope, constraints, risks, exclusions

**Scope**
- One static single page (`index.html` plus CSS and JS), with all 8 `data-section` blocks: intro, education, subjects, activities (achievements, experience, extracurriculars, skills, languages), projects, plans, contact, privacy.
- Content mapping: hobbies, olympiads and Tech Orda go under `activities`; the "Villages" game and the public repos go under `projects`.
- Client-side i18n: one dictionary per language (kk, ru, en) with identical keys. A `data-i18n` attribute marks each text node, and the script also updates `<html lang>`, `<title>` and the meta description.
- No build step, no frameworks, system fonts. Hosted on InfinityFree over HTTPS, source in a public GitHub repo.

**Constraints**
- One student, 4 days, no purchases.
- Only facts from the block may be published.
- No login.

**Risks and mitigations**

| Risk | Mitigation |
|---|---|
| Missing or untranslated strings in kk/ru | Key-parity check script (same keys in all 3 dictionaries) and a Playwright test that fails on any visible `data-i18n` key left untranslated. |
| Machine-translated Kazakh sounds unnatural | Review the Kazakh text myself and keep sentences short. |
| Accidentally publishing private data (email, phone, photos, grades) | A pre-commit/CI grep for `@`, phone patterns and image files, plus a manual checklist. |
| Grader cannot find markers on a mobile viewport | Put the language buttons in the header and the menu button `data-testid="menu"` on mobile, and test at 375 px. |
| InfinityFree injects scripts or an ad banner, or serves `http://` | Test on the live URL early (day 2). If HTTPS or injected content is a problem, adjust the HTML. |
| Wording about the Radiogram and Rette work may be sensitive | Describe it in text only, without a link to ai.radiogram.kz unless I approve it. |
| Scope creep from animations | Animations are Iteration 2 and optional. |

**Explicit exclusions**
- Login or authentication, a backend or database, a form that sends messages, analytics or cookies, third-party scripts or fonts.
- Any photos, a CV download, grades, phone, email or address.
- A link to the "Villages" game (no URL in the facts), and any personal data of teammates.

**Open decisions for me**
- Do I want to link ai.radiogram.kz?
- The assignment requires localized validation messages, but I have no contact form (no email is published). The plan therefore adds a small subjects filter with a minimum-length hint (FR-12). Say if you prefer another approach.

## 3. Requirements (readable form)

**Functional**
- **FR-01** The single page contains exactly one block per `data-section` value (intro, education, subjects, activities, projects, plans, contact, privacy). Intro shows name, city and a short bio.
- **FR-02** Buttons `data-testid` lang-kk, lang-ru and lang-en are always reachable in the header. Switching updates all text, `<html lang>`, `<title>` and the meta description.
- **FR-03** The language choice is saved in localStorage and a `?lang=` URL parameter, and the default comes from the browser language (fallback en).
- **FR-04** The header navigation has anchor links to the sections. On mobile it collapses behind a button with `data-testid="menu"`.
- **FR-05** Education lists KBTU (BSc Information Systems, Sep 2024 – Jun 2028 expected, 5th semester) and Maximum School, Shymkent (2024).
- **FR-06** Subjects are grouped by semester (3, 4 and Fall 2026 in progress) with a completed or in-progress status and no grades.
- **FR-07** Activities show achievements (ICPC Honorable Mention, Decentrathon 5.0 and 6.0), experience (Rette, Tasker AI, Activat VC, tutoring), Tech Orda, olympiads and hackathons, skills and languages.
- **FR-08** Projects are cards with a title, description and stack. Links go only to the two public course repos and my GitHub profile.
- **FR-09** Plans cover Deep Learning and Computer Vision electives, Tech Orda (Apr 2027), graduating in 2028, and an AI/ML engineer career.
- **FR-10** Contact has only the GitHub and LinkedIn links, opened with `rel="noopener noreferrer"`.
- **FR-11** The privacy statement is in all 3 languages. It says nothing is collected, only the language preference is stored locally, and no phone, email, address, grades, documents or photos are published.
- **FR-12** A subjects filter requires at least 2 characters and shows a localized validation message otherwise.
- **FR-13** Light/dark theme and scroll-reveal animations that respect `prefers-reduced-motion`.
- **FR-14** Public GitHub repo with a README (run, deploy, test steps), site uploaded to InfinityFree `htdocs`, and `index.html` at the root.

**Non-functional**
- **NFR-01 Responsive:** no horizontal scroll from 375 to 1440 px, and touch targets of at least 44 px.
- **NFR-02 Usability:** one-tap language switch, the current language is visibly marked (`aria-pressed`), and navigation depth is one level.
- **NFR-03 Accessibility (structure):** landmarks (header, nav, main, footer), one h1, logical heading order, alt on every image, correct `lang`.
- **NFR-04 Accessibility (interaction):** full keyboard operation, visible focus, skip link, contrast of at least 4.5:1, axe with 0 serious/critical issues.
- **NFR-05 Privacy:** the repo and site contain no phone, email, address, grades, documents or photos, and no trackers or cookies.
- **NFR-06 Security:** HTTPS only, no `http://` assets, no secrets in the repo, no third-party scripts, and DOM updates via `textContent`.
- **NFR-07 Performance:** transferred size under 300 KB, Lighthouse mobile performance of at least 90, no render-blocking external resources.
- **NFR-08 Maintainability:** translations in one file per language with identical keys, no build step, a README, and a consistent file structure.
- **NFR-09 Encoding and compatibility:** UTF-8, Kazakh letters (ә ғ қ ң ө ұ ү һ і) render correctly, works in current Chrome, Firefox, Safari and iOS Safari.

## 4. User stories and acceptance criteria

**US-01** (FR-02) As a visitor I want to switch between Kazakh, Russian and English so that I can read the site in my language.
- **AC-01** Given any main page, when it loads, then lang-kk, lang-ru and lang-en are present and visible (inside the menu on mobile).
- **AC-02** Given the page in English, when I click lang-kk (or lang-ru), then `<html lang>` becomes kk (or ru), and the title, meta description, navigation, buttons, section text and validation messages are in that language with no raw keys visible.
- **AC-03** Given I chose Russian, when I reload the page, then it opens in Russian.

**US-02** (FR-04) As a mobile visitor I want a compact menu so that I can reach any section.
- **AC-04** Given a 375 px viewport, when the page loads, then `scrollWidth` is at most 375.
- **AC-05** Given 375 px with the menu closed, when I tap the menu button, then navigation and language buttons appear, and tapping a link closes the menu and scrolls to that section.

**US-03** (FR-05) As an instructor I want to see the owner's education so that I understand their background.
- **AC-06** Given the education section, when I read it in any language, then it shows KBTU, BSc Information Systems, Sep 2024 – Jun 2028 (expected), and Maximum School, Shymkent, 2024.

**US-04** (FR-06) As a recruiter I want to see completed subjects so that I can gauge their foundation.
- **AC-07** Given the subjects section, when it renders, then semester 3, semester 4 and Fall 2026 (in progress) are listed with their statuses, and no grade values appear.

**US-05** (FR-07) As a recruiter I want achievements and experience so that I can assess practical results.
- **AC-08** Given the activities section, when it renders, then it lists the ICPC 2025 Honorable Mention, Decentrathon 5.0 and 6.0, the three roles plus tutoring, and Tech Orda, all with dates.

**US-06** (FR-08) As a visitor I want to see projects so that I can open the public code.
- **AC-09** Given the projects section, when I inspect it, then each card has a title and description, and every link is `https://`, points to an approved GitHub URL, and has `rel="noopener noreferrer"`.

**US-07** (FR-10) As a recruiter I want professional links so that I can contact the owner safely.
- **AC-10** Given the contact section, when I look for contacts, then GitHub and LinkedIn links are present and open in a new tab, and no email or phone is shown.

**US-08** (FR-11) As a visitor I want a privacy statement so that I know what happens with my data.
- **AC-11** Given the privacy section in each language, when I read it, then it states that no personal data is collected and that only the language preference is stored locally.
- **AC-12** Given the repository files, when scanned, then there is no email address, no phone number, no image of a person and no secret.

**US-09** (FR-01) As a grader I want the required markers so that checks can be automated.
- **AC-13** Given the page, when queried, then exactly one element exists for each `data-section` value: intro, education, subjects, activities, projects, plans, contact, privacy.
- **AC-14** Given the page head, when inspected, then it has meta charset utf-8, a viewport meta and a non-empty meaningful title, and every `img` has an `alt` attribute.
- **AC-15** Given the deployed site, when crawled, then every internal and external link returns 200 and no resource uses `http://`.

**US-10** (FR-04) As a keyboard or screen-reader user I want accessible navigation so that I can use the site without a mouse.
- **AC-16** Given keyboard-only use, when I press Tab from the top, then the skip link comes first, and all navigation, language and menu controls are reachable with a visible focus and activate with Enter or Space.
- **AC-17** Given axe-core run on each language, when it finishes, then there are 0 serious or critical violations and text contrast is at least 4.5:1.

**US-11** (FR-12) As a visitor I want to filter subjects so that I can find a topic quickly.
- **AC-18** Given the filter with 1 character, when I submit, then a validation message appears in the current language.
- **AC-19** Given 2 or more characters, when I submit, then only matching subjects stay visible.

**US-12** (FR-13) As a motion-sensitive visitor I want reduced animation so that the site is comfortable.
- **AC-20** Given `prefers-reduced-motion: reduce`, when I scroll, then no reveal animation or smooth scrolling runs.

**US-13** (FR-14) As the owner I want a public repo and a live HTTPS site so that the course can verify my work.
- **AC-21** Given the InfinityFree URL, when I open it with `http://` or `https://`, then the page loads over HTTPS with a valid certificate and no mixed content.
- **AC-22** Given the GitHub repo, when opened anonymously, then it is public, has a README with deploy steps, and the commit history shows both iterations.

**Test traceability (one test per AC)**

| Tool | ACs |
|---|---|
| Playwright (mobile and desktop, 3 languages) | AC-01 to AC-10, AC-13, AC-14, AC-16, AC-18 to AC-20 |
| Static script (`grep` and key parity) | AC-11, AC-12 |
| Link checker on the live URL | AC-15, AC-21 |
| axe-core and Lighthouse | AC-17, NFR-04, NFR-07 |
| Manual checklist (README) | AC-22 |

## 5. Prioritized backlog

**Iteration 1: working trilingual MVP (days 1–2)**
1. Repo, file structure, README skeleton (FR-14, NFR-08).
2. HTML skeleton with 8 `data-section` blocks and head metadata (FR-01, NFR-09, AC-13, AC-14).
3. i18n engine with 3 dictionaries and switcher (FR-02, AC-01, AC-02).
4. Header navigation and mobile menu (FR-04, AC-04, AC-05).
5. Content sections: education, subjects, activities, projects, plans, contact, privacy (FR-05 to FR-11).
6. Responsive CSS at 375 px, privacy/security basics (NFR-01, NFR-03, NFR-05, NFR-06).
7. Playwright smoke tests, first InfinityFree upload (AC-21).

**Iteration 2: quality, accessibility, animations, hardening (days 3–4)**
1. Persistence and default language (FR-03, AC-03).
2. Accessibility pass: skip link, focus, contrast, axe (NFR-04, AC-16, AC-17).
3. Subjects filter with localized validation (FR-12, AC-18, AC-19).
4. Theme and reveal animations with reduced-motion support (FR-13, AC-20).
5. Performance tuning and Lighthouse (NFR-07).
6. Link crawl, secret/PII scan, final deploy, README and test report (AC-12, AC-15, AC-22).

## 6. CSV

Parent is empty for FR and NFR rows.

```csv
id,type,parent,text,priority,iteration
FR-01,FR,,"Single page with exactly one block per data-section value: intro, education, subjects, activities, projects, plans, contact, privacy",high,1
FR-02,FR,,"Language buttons data-testid lang-kk, lang-ru, lang-en in the header; switching updates all text, html lang, title and meta description",high,1
FR-03,FR,,"Persist language in localStorage and ?lang= parameter; default from browser language with fallback to English",medium,2
FR-04,FR,,"Header navigation with section anchors; on mobile a collapsible menu opened by a button with data-testid menu",high,1
FR-05,FR,,"Education section: KBTU BSc Information Systems Sep 2024 - Jun 2028 expected, 5th semester; Maximum School Shymkent 2024",high,1
FR-06,FR,,"Subjects grouped by semester (3, 4, Fall 2026 in progress) with status and no grades",high,1
FR-07,FR,,"Activities: achievements, experience, Tech Orda, olympiads and hackathons, skills and languages",high,1
FR-08,FR,,"Project cards with title, description and stack; links only to approved public GitHub URLs",medium,1
FR-09,FR,,"Plans section: ML electives, Tech Orda Apr 2027, graduation 2028, AI/ML engineer career",medium,1
FR-10,FR,,"Contact section with GitHub and LinkedIn links only, opened with rel noopener noreferrer",high,1
FR-11,FR,,"Privacy statement in three languages: no data collected, only language preference stored locally, no private data published",high,1
FR-12,FR,,"Subjects filter requiring at least 2 characters with localized validation message",medium,2
FR-13,FR,,"Light/dark theme and scroll-reveal animations respecting prefers-reduced-motion",low,2
FR-14,FR,,"Public GitHub repo with README; static files deployed to InfinityFree htdocs with index.html at root",high,1
NFR-01,NFR,,"Responsive: no horizontal scroll from 375 to 1440 px; touch targets at least 44 px",high,1
NFR-02,NFR,,"Usability: one-tap language switch, current language marked with aria-pressed, one-level navigation",medium,1
NFR-03,NFR,,"Accessibility structure: landmarks, one h1, logical headings, alt on every image, correct lang",high,1
NFR-04,NFR,,"Accessibility interaction: keyboard operable, visible focus, skip link, contrast at least 4.5:1, axe 0 serious or critical",high,2
NFR-05,NFR,,"Privacy: no phone, email, address, grades, documents or photos in repo or site; no trackers or cookies",high,1
NFR-06,NFR,,"Security: HTTPS only, no http:// assets, no secrets in repo, no third-party scripts, DOM updates via textContent",high,1
NFR-07,NFR,,"Performance: transferred size under 300 KB, Lighthouse mobile performance at least 90, no render-blocking external resources",medium,2
NFR-08,NFR,,"Maintainability: one translation file per language with identical keys, no build step, README, consistent structure",medium,1
NFR-09,NFR,,"UTF-8 and Kazakh letters render correctly; works in current Chrome, Firefox, Safari and iOS Safari",medium,1
US-01,US,FR-02,"As a visitor I want to switch between Kazakh, Russian and English so that I can read the site in my language",high,1
US-02,US,FR-04,"As a mobile visitor I want a compact menu so that I can reach any section",high,1
US-03,US,FR-05,"As an instructor I want to see the owner's education so that I understand their background",high,1
US-04,US,FR-06,"As a recruiter I want to see completed subjects so that I can gauge their foundation",high,1
US-05,US,FR-07,"As a recruiter I want achievements and experience so that I can assess practical results",high,1
US-06,US,FR-08,"As a visitor I want to see projects so that I can open the public code",medium,1
US-07,US,FR-10,"As a recruiter I want professional links so that I can contact the owner safely",high,1
US-08,US,FR-11,"As a visitor I want a privacy statement so that I know what happens with my data",high,1
US-09,US,FR-01,"As a grader I want the required markers so that checks can be automated",high,1
US-10,US,FR-04,"As a keyboard or screen-reader user I want accessible navigation so that I can use the site without a mouse",high,2
US-11,US,FR-12,"As a visitor I want to filter subjects so that I can find a topic quickly",medium,2
US-12,US,FR-13,"As a motion-sensitive visitor I want reduced animation so that the site is comfortable",low,2
US-13,US,FR-14,"As the owner I want a public repo and a live HTTPS site so that the course can verify my work",high,1
AC-01,AC,US-01,"Given any main page, when it loads, then lang-kk, lang-ru and lang-en buttons are present and visible (inside the menu on mobile)",high,1
AC-02,AC,US-01,"Given the page in English, when I click lang-kk or lang-ru, then html lang becomes kk or ru and title, meta description, navigation, buttons, section text and validation messages are in that language with no raw keys visible",high,1
AC-03,AC,US-01,"Given I chose Russian, when I reload the page, then it opens in Russian",medium,2
AC-04,AC,US-02,"Given a 375 px viewport, when the page loads, then scrollWidth is at most 375",high,1
AC-05,AC,US-02,"Given 375 px with the menu closed, when I tap the menu button, then navigation and language buttons appear and tapping a link closes the menu and scrolls to the section",high,1
AC-06,AC,US-03,"Given the education section, when I read it in any language, then it shows KBTU, BSc Information Systems, Sep 2024 - Jun 2028 expected, and Maximum School Shymkent 2024",high,1
AC-07,AC,US-04,"Given the subjects section, when it renders, then semester 3, semester 4 and Fall 2026 in progress are listed with statuses and no grade values appear",high,1
AC-08,AC,US-05,"Given the activities section, when it renders, then it lists the ICPC 2025 Honorable Mention, Decentrathon 5.0 and 6.0, the three roles plus tutoring, and Tech Orda, all with dates",high,1
AC-09,AC,US-06,"Given the projects section, when I inspect it, then each card has a title and description and every link is https, points to an approved GitHub URL and has rel noopener noreferrer",medium,1
AC-10,AC,US-07,"Given the contact section, when I look for contacts, then GitHub and LinkedIn links are present and open in a new tab and no email or phone is shown",high,1
AC-11,AC,US-08,"Given the privacy section in each language, when I read it, then it states that no personal data is collected and only the language preference is stored locally",high,1
AC-12,AC,US-08,"Given the repository files, when scanned, then there is no email address, no phone number, no image of a person and no secret",high,1
AC-13,AC,US-09,"Given the page, when queried, then exactly one element exists for each data-section value: intro, education, subjects, activities, projects, plans, contact, privacy",high,1
AC-14,AC,US-09,"Given the page head, when inspected, then it has meta charset utf-8, a viewport meta and a non-empty meaningful title, and every img has an alt attribute",high,1
AC-15,AC,US-09,"Given the deployed site, when crawled, then every internal and external link returns 200 and no resource uses http://",high,2
AC-16,AC,US-10,"Given keyboard-only use, when I press Tab from the top, then the skip link comes first and all navigation, language and menu controls are reachable with visible focus and activate with Enter or Space",high,2
AC-17,AC,US-10,"Given axe-core run on each language, when it finishes, then there are 0 serious or critical violations and text contrast is at least 4.5:1",high,2
AC-18,AC,US-11,"Given the filter with 1 character, when I submit, then a validation message appears in the current language",medium,2
AC-19,AC,US-11,"Given 2 or more characters, when I submit, then only matching subjects stay visible",medium,2
AC-20,AC,US-12,"Given prefers-reduced-motion reduce, when I scroll, then no reveal animation or smooth scrolling runs",low,2
AC-21,AC,US-13,"Given the InfinityFree URL, when I open it with http or https, then the page loads over HTTPS with a valid certificate and no mixed content",high,1
AC-22,AC,US-13,"Given the GitHub repo, when opened anonymously, then it is public, has a README with deploy steps and the commit history shows both iterations",high,2
```

When you're ready to start coding, say go and I'll begin with Iteration 1. First I'd like your answers to the two open decisions: the Radiogram link and the subjects filter.
````

## Output used
Audience table, scope, risks, exclusions, all FR/NFR/US/AC and the backlog became `docs/01_requirements.md` and `docs/requirements.csv` (14 FR, 9 NFR, 13 US, 22 AC).

## Problems found
- It proposed Playwright and axe-core, which would add packages to a project that has no build step.
- It left two decisions open (link to the internship product; how to have validation messages without a form).
- FR-13 assumed a manual theme toggle, which adds scope.

## Changes made
- Radiogram is described in text only (no link) — my decision.
- Kept the subjects filter (FR-12) as the source of localized validation messages.
- FR-13 changed to an automatic system-based theme.
- AC-17 / NFR-04 now use a Lighthouse accessibility audit; browser tests use a dependency-free Chrome DevTools Protocol runner instead of Playwright.

## Verification sources
I checked every fact against my CV and my own answers; a script confirmed that every US has at least one AC and that both iterations are present (`docs/requirements.csv`).
