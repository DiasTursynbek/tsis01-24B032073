# Supervision checkpoints

**No teacher supervision checkpoint took place for this project.** I started TSIS #01 on 2 December 2026, four days before the deadline (6 December 2026), and no checkpoint meeting was held in that period. No approval or feedback from the teacher was received, so none is reported here.

Below is what existed at each planned checkpoint, so that a reviewer can see the state of the work at that point. Changes to the plan came from my own tests and from the AI review, not from a checkpoint.

## 01 Requirements

- Status: **not held**.
- Ready for review: scope, public/private content, user stories, acceptance criteria and a two-iteration backlog — `docs/01_requirements.md`, `docs/requirements.csv`, `docs/02_content_privacy.md` (commits 767226a "T1", dee4adc "T2", 2 Dec 2026).
- Changes after the checkpoint: none (no checkpoint). Later changes to the requirements came from the AI review (AC-01/AC-05 wording, FR-08 "stack where verified"; see `docs/05_ai_review.md`, R-12, R-23).

## 02 Design

- Status: **not held**.
- Ready for review: sitemap, desktop and mobile wireframes, sequence and component diagrams, architecture and the multilingual plan — `docs/03_design.md`, `docs/diagrams/` (commit 1d70be5 "T3", 2 Dec 2026).
- Changes after the checkpoint: none (no checkpoint). Later design changes came from testing: decision D-05 (reveal animation never hides content) and the 1200 px header breakpoint (Russian navigation wrapped at 1280 px).

## 03 Prototype

- Status: **not held**.
- Ready for review: the first AI-generated version of the site and the repository structure (commit 84006e7 "T4", first output saved unchanged in `docs/evidence/first-output/`), the automated tests (commit c8c69a9) and the identified risks in `docs/01_requirements.md`.
- Changes after the checkpoint: none (no checkpoint). The first test run found hidden sections (B-13), fixed in AI exchange 04.

## 04 Quality

- Status: **not held**.
- Ready for review: traceability `docs/requirements.csv` → `docs/tests.csv`, executed test runs in `docs/evidence/runs/`, the agentic review and my decisions in `docs/05_ai_review.md`, Lighthouse results in `docs/evidence/lighthouse-summary.md`.
- Changes after the checkpoint: none (no checkpoint).

## 05 Launch

- Status: **not held**.
- Ready for review: public URL https://24b032073.free.nf (deployed 2 Dec 2026), deployment evidence in `docs/06_deployment.md`, reflection in `docs/07_reflection.md`, release tag `v1.0`.
- A short demonstration can be given when the teacher asks for it.
