# Changelog

All notable changes to Research Route are documented here.

## [3.0.0 — Research Route V3] - 2026-12-08

Clean-slate redesign focused on publishable paper quality, low token footprint, interactive adaptability, and deterministic verification of real peer-review failure modes.

### Added

- **Startup pace selector:** choose between *Step-by-step (user leads)*, *Guided pilot (skill leads, 3 checkpoints)*, and *Autonomous draft* (`[PLACEHOLDER: ...]` + `DRAFT` status, zero fake humans).
- **Minimal project workspace (`check.py init`):** 5 core files (`BRIEF.md`, `VENUE.json`, `SOURCES.md`, `library.bib`, `manuscript/paper.md`) instead of 100+ governance artifacts.
- **Scientific & editorial linter (`research-route/scripts/check.py`):**
  - Hard compliance checks against live `VENUE.json` rules on `.md`, `.docx`, and `.tex` (all-inclusive vs. body-only word caps, Spanish/English abstract caps, keyword count and title-overlap rule, forbidden section numbering, bibliography size vs. journal median, double-blind `docProps/core.xml` audit).
  - Direct manuscript-level enforcement blocking `abstract_only` sources used as `core_interlocutor` or cited with verbatim quotes / page locators.
  - Anachronistic citation detector (event year > cited publication year), section cross-reference checker, clean Chicago Markdown footnote handling (`[^1]:`), and internal leak detection.
  - Identity hygiene gate: ISO 7064 Mod 11-2 ORCID validation, explicit block of Josiah Carberry test ORCID and `.example` domains, clean separation of `draft` (placeholders allowed) vs. `submission` (zero placeholders).
  - Optional `--live` verification for DOIs, Crossref retraction flags, ORCID existence, and repository URLs.
  - Built-in `export` command (`pandoc` wrapper) with `--blind` disclosure stripping and DOCX `docProps/core.xml` metadata scrubbing.
- **Adaptive substantive checks (`references/substantive-checks.md`):** concise, genre-adaptive checks loaded only when relevant.
- **Clean-room adversarial referee (`references/clean-room-referee.md`):** isolated fresh-subagent audit protocol requiring live literature gap checks, empirical/code/query stress tests, and live venue compliance verification.
- **Real-paper regression suite (`tests/test_check_v3.py`):** automated tests reproducing the concrete failure patterns observed across four external peer reviews (QSS, RES, *Synthese*, RIS).

### Removed

- Legacy `route.py` (2,815 LOC), `work-items/`, POSIX lockfiles, schema v1/v2 migration machinery, 16-field per-source card templates, 10-file venue article templates, mandatory 10-question researcher interviews, and same-context simulated peer reviews. (V2 Slim remains preserved on branch `codex/research-route-slim`.)
