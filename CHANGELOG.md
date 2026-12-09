# Changelog

All notable changes to Research Route are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [3.0.0] - 2026-12-08

**Research Route V3 — Clean-Slate Redesign.** Rebuilt from forensic referee audits of four full-length manuscripts across four disciplines and journals (*Quantitative Science Studies*, *Revista Española de Sociología*, *Synthese*, and *Revista Internacional de Sociología*). Cuts ~90% of V2's administrative ceremony and redirects that budget into live journal compliance, citation-graph depth, honest claim-to-evidence calibration, zero fabricated human identity, and an independent clean-room referee pass.

### Added

- **Interactive startup pace selector (`skills/research-route/SKILL.md`):** choose at session start between *Step-by-step (user leads)*, *Guided pilot (skill leads, 3 high-value checkpoints)*, and *Autonomous draft* (runs end-to-end with explicit `[PLACEHOLDER: ...]` tags and `DRAFT — PENDING HUMAN REVIEW` status, never fabricating authors, affiliations, ORCIDs, grants, or approvals).
- **Minimal 5-file workspace initializer (`check.py init`):** creates `BRIEF.md`, `VENUE.json`, `SOURCES.md`, `library.bib`, and `manuscript/paper.md` (with optional `analysis/`, `REFEREE.md`, and `release/`), replacing ~115 governance files. Refuses to initialize inside the skill directory or into non-empty directories.
- **Zero-dependency scientific & editorial linter and exporter (`skills/research-route/scripts/check.py`, 885 LOC, Python stdlib only):**
  - **Live venue compliance (`VENUE.json`)** on `.md`, `.docx`, and `.tex`: all-inclusive vs. body-only word caps, minimum word warnings, Spanish/English abstract caps, keyword min/max counts and title-overlap rules, forbidden section numbering, bibliography size vs. journal median, and double-blind DOCX `docProps/core.xml` metadata and body ORCID leak checks.
  - **Direct manuscript-level source access gate:** blocks `abstract_only` sources used as `core_interlocutor`, cited with page/section locators, or cited alongside verbatim quotations.
  - **Scholarly consistency & hygiene checks:** anachronistic citation detector (event year > cited publication year), section cross-reference checker (catches off-by-one numbering), clean Chicago Markdown footnote handling (`[^1]:`), and internal pipeline leak detection (`BRIEF.md`, `VENUE.json`, `check.py`, `route.py`, script filenames).
  - **Identity & placeholder hygiene:** ISO 7064 Mod 11-2 ORCID checksum validation, explicit block of the Josiah Carberry test ORCID (`0000-0002-1825-0097`) and reserved `.example` email domains, and clean separation of `--mode draft` (honest placeholders logged as `INFO`) vs. `--mode submission` (every unresolved `[PLACEHOLDER]` and `[BLOCKED]` tag fails as `ERROR`).
  - **Optional `--live` online verification:** checks DOIs against Crossref and DataCite, flags Crossref retraction notices unless marked as adverse controls, checks ORCID existence on `pub.orcid.org`, and detects 404 repository URLs (GitHub/GitLab/OSF).
  - **Built-in `export` command (`pandoc` wrapper):** compiles `.docx` and `.tex` with `--citeproc` and copies `library.bib`, with `--blind` stripping YAML `author`, `<!-- BEGIN DISCLOSURES -->` blocks, and disclosure/acknowledgment sections while scrubbing DOCX `docProps/core.xml` metadata (`creator`, `lastModifiedBy`, `description`, `subject`).
- **Genre-adaptive substantive checks (`skills/research-route/references/substantive-checks.md`):** concise discipline-aware checklists for conceptual/humanities, empirical/mixed-methods, modeling/simulation/benchmark, and literature-review manuscripts, loaded only when relevant.
- **Clean-room adversarial referee protocol (`skills/research-route/references/clean-room-referee.md`):** fresh, isolated subagent audit with zero conversation history requiring live literature-gap verification, one real empirical/code/query stress test when applicable, argument/register scrutiny, and live journal desk-reject verification.
- **`skills.sh` CLI packaging (`skills/research-route/`):** reorganized the skill directory under `skills/research-route/` with `name: research-route` and `metadata.version: "3.0.0"` for one-command installation via `npx skills add nestorfernando3/research-route`.
- **Real-paper regression test suite (`tests/test_check_v3.py`):** 8 automated tests reproducing concrete peer-review failure patterns from QSS, RES, *Synthese*, and RIS, plus workspace isolation, draft/submission placeholder modes, blinded DOCX metadata scrubbing, and CLI entrypoints.

### Changed

- Streamlined `skills/research-route/SKILL.md` (~950 words) and `skills/research-route/agents/openai.yaml` for the V3 workflow and `$research-route` invocation.
- Updated CI (`.github/workflows/test.yml`) to validate `tests/test_check_v3.py` and `skills/research-route/scripts/check.py --help` on Python 3.11.
- Promoted Research Route V3 to the `main` default branch. V2 Slim remains archived on branch `codex/research-route-slim` and tag `v2.1.0`.

### Removed

- Legacy `route.py` (2,815 LOC), `work-items/`, POSIX lockfiles, schema v1/v2 migration machinery, 16-field per-source card templates, 10-file venue article essay templates, mandatory 10-question researcher interviews, `evaluations/` harness files, and same-context simulated peer reviews.

### Validation

- 8/8 automated tests pass (`python3 -m unittest discover -s tests -v`), including blinded DOCX export and `docProps/core.xml` scrubbing via `pandoc`.
- CLI help and exit-code smoke tests pass.

## [2.1.0] - 2026-08-28

**Research Route Slim — Hardened Release Gates** (merged to `main` in PR #1; archived on branch `codex/research-route-slim` and tag `v2.1.0`).

### Cleaner release prose

- Blocked local research paths, bibliography and matrix filenames, source-card and work-item identifiers, access-state labels, and pending-verification language from publication prose.
- Required search and verification history to be rewritten as scholarly method before release.
- Added a regression case based on an observed traceability leak in a rendered manuscript.

### Stronger argument and release gates

- Required structured claim records at argument and release checkpoints, reconciled `CLAIMS.md` with `claims/`, and linked claim evidence to existing source cards.
- Blocked unresolved manuscript-targeted claims and orphan PDF, DOCX, and HTML artifacts at release.
- Checked release scaffolding and declared word counts against the artifact.
- Bound release approval to current source-manuscript and DOCX hashes, and kept material review debt blocking the argument review.
- Made failed `advance` calls validate their output before creating work state.
- Added regression tests for stale approval, unsafe release paths, deferred material work, partial `advance` state, and file-backed handoff replay; the suite passed 114 tests.

## [2.0.0] - 2026-08-08

**Research Route Slim — Adaptive v2.**

### Faster everyday work

- Added an adaptive route that moves routine exploration quickly and reserves deep checks for decisions that can damage the paper.
- Added `advance` for recording a small result in one command.
- Grouped deferred work into two reviews: one for argument and evidence, and one for final release quality.
- A local replay of five routine tasks used 55.6% fewer commands and 54.6% less elapsed time than the detailed route.

### Cleaner academic manuscripts

- Added prose checks for internal file names, scripts, version labels, ledger fragments, telegraphic sentences, and promotional or combative language.
- Added release checks for Markdown, text, LaTeX, and DOCX artifacts.
- Kept the final manuscript separate from research ledgers, reproducibility materials, and internal production notes.
- Added progressive venue work: three full texts could support an early orientation; ten were required before submission.

### Safer project state

- Added schema v2 with structured claims, release records, risk levels, verification, review debt, and author approval.
- Added `research`, `venue`, `prose`, `release`, and `submission` checkpoints.
- Added safe v1 migration with a mandatory dry run, legacy-cycle normalization, handoff refresh, and explicit privacy blocks.
- Existing schema-v1 projects remained readable until their owner chose to migrate.

### Validation

- 100 automated tests passed.
- Skill validation and Python compilation passed.
- Migration and adaptive-route replays passed on temporary copies of PAIDEIA, *Suicidal Empathy*, and the fascism project. Existing parallel state and private material remained visible as intentional blocks.

## [1.1.0] - 2026-07-18

**Research Route Slim — Compact Prompt Edition.**

### Added

- Published `research-route-slim`, a compact 800-word variant with decision-first responses.
- Added public six-scenario benchmark evidence: median 16.5/20 and zero critical failures.
- Updated installation instructions and agent metadata for the Slim variant.

### Validation

- 86 tests passed.
- Skill validation passed.
- All six Slim scenario scores matched their selected GREEN scores.
- No superiority claim over the original Research Route version was made.

## [1.0.0] - 2026-07-14

**Initial Research Route Release.**

### Added

- Portable, file-backed academic writing skill (`ROUTE.md`, `HANDOFF.md`, `RESEARCHER.md`, `VENUE.md`, `CLAIMS.md`, `DECISIONS.md`) designed to survive agent switches and long revision cycles.
- Standard-library Python CLI (`route.py`) with descriptor-pinned POSIX safety for workspace initialization, work-item allocation, claim tracking, validation, and handoffs.
- Researcher profile privacy boundaries, venue fingerprinting, contribution pressure-testing, and bilingual Spanish/English terminology support.
- Project README, logo, and baseline evaluation harness.
