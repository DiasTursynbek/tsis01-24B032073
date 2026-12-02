# Verification of the agentic review (exchange 06) — 2026-12-02 11:48

Checked by me in Chrome (chrome-devtools) on the local server and with grep.

## R-01 Student ID in the page
$ grep -rn "24B032073" src/
    src/index.html:270:      <p><a href="https://github.com/DiasTursynbek/tsis01-24B032073" target="_blank" rel="noopener noreferrer" data-i18n="foot_source">Source code of this site on GitHub</a></p>

## R-02 filter after language change (EN "learn" -> click РУС)
- visible in EN: Introduction to Machine Learning, Machine Learning
- after РУС: input still "learn", visible: Введение в машинное обучение, Машинное обучение — the Russian cards do not contain "learn" (inconsistent state) → confirmed

## R-09 focus order (1280 px)
- DOM order of header controls: brand, lang-kk, lang-ru, lang-en, About, Education … while CSS shows nav before the language buttons → confirmed

## R-10 mobile menu in landscape 667x375
- menu open: header height 461 px > viewport 375 px; last link (Privacy) bottom 444 px, not reachable; nav overflow-y visible, max-height none → confirmed

## R-20 placeholder contrast (light theme)
- ::placeholder rgb(117,117,117) on rgb(244,246,250) ≈ 4.25:1 < 4.5:1 → confirmed

## R-13 skills
- every skill chip (Python, TypeScript, JavaScript, C++, SQL, React, Vite, Tailwind CSS, FastAPI, Supabase, PostgreSQL, LLM agents, prompt engineering, GitHub Actions) is listed in my CV → finding not supported

## Browser re-check of the fixes (chrome-devtools)
- R-10: 667x375 landscape, menu open: nav bottom 371 px ≤ 375, overflow-y auto, scrollable → fixed
- R-02: EN "learn" → РУС: input "learn", no Russian card visible (filter re-applied in the new language, "no match" shown) → fixed
- R-20: light theme placeholder rgb(74,83,101) on rgb(244,246,250) = 7.15:1 → fixed
- R-18: language buttons aria-label Қазақша/kk, Русский/ru, English/en → fixed
