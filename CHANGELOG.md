# Changelog

All notable changes to Research Route are documented here.

This changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [3.0.0] - 2026-12-08

A clean-slate redesign informed by peer-review audits of four manuscripts across *Quantitative Science Studies*, *Revista Española de Sociología*, *Synthese*, and *Revista Internacional de Sociología*. Version 3 cuts about 90% of v2's bookkeeping files so sessions stay focused on journal requirements, literature depth, honest claims, and independent review.

### Added

- Three session modes at startup: step-by-step (you approve each decision), guided (the agent pauses at three checkpoints), and autonomous draft (runs end-to-end with explicit placeholders and never invents author details).
- A five-file workspace (brief, journal rules, sources table, bibliography, and manuscript, plus optional folders for analysis, referee notes, and exports), replacing more than 100 tracking files from v2. Setup (`check.py init`) refuses to overwrite a non-empty folder or run inside the skill directory.
- Live journal checks (`check.py`, using only the Python standard library) for word and abstract limits, keyword rules, section numbering, bibliography depth, and double-blind compliance across Markdown, Word, and LaTeX files.
- Source-access rules that stop unread, abstract-only papers from being used as central sources, quoted verbatim, or cited with page numbers.
- Consistency checks for anachronistic citations (events dated after the cited source), broken section cross-references, and leaked internal filenames, with clean support for Chicago Markdown footnotes.
- Author and placeholder safeguards that validate ORCID numbers, reject known dummy ORCIDs (such as Josiah Carberry) and `.example` emails, allow marked placeholders during drafting, and block unresolved placeholders before submission.
- Optional online verification (`--live`) to check DOIs via Crossref and DataCite, flag retracted citations (unless marked as adverse controls), verify ORCID profiles, and catch broken GitHub, GitLab, or OSF links.
- Built-in Word (`.docx`) and LaTeX (`.tex`) export via `pandoc` (`check.py export`), including a `--blind` option that strips author fields and disclosures and clears identifying metadata from exported Word files.
- Short checklists tailored to conceptual and humanities papers, empirical and mixed-methods studies, modeling or benchmark work, and literature reviews, loaded only when relevant.
- An independent referee pass run in a fresh agent session with no conversation history. It checks online for missing literature, runs a targeted empirical or analytical stress test when applicable, reviews argument and tone, and checks journal desk-reject rules.
- One-command installation with `npx skills add nestorfernando3/research-route`.

### Changed

- Shortened the main skill instructions to roughly 950 words to lower token use and support `$research-route` invocation.
- Moved the skill into `skills/research-route/` for automatic discovery by coding agents and the `skills` CLI.
- Promoted Research Route V3 to the `main` branch. V2 Slim remains available on the `codex/research-route-slim` branch and the `v2.1.0` tag.

### Removed

- The legacy `route.py` CLI, work-item folders, file locks, and v1/v2 migration tooling.
- Heavyweight setup and tracking templates: 16-field source cards, 10-article venue essays, mandatory 10-question researcher interviews, old evaluation harness files, and same-context simulated peer reviews.

## [2.1.0] - 2026-08-28

Hardened release checks for Research Route Slim (archived on the `codex/research-route-slim` branch and the `v2.1.0` tag).

### Added

- Prose checks that stop internal file paths, tracking IDs, access labels, and draft verification notes from leaking into published text.
- Requirements to rewrite search and verification history as normal scholarly method before release.
- Checks that verify declared word counts against the exported file and block stray PDF, DOCX, and HTML artifacts.

### Changed

- Required structured claim records linked to sources at review and release checkpoints, and blocked unresolved claims from release.
- Tied release approval to the current manuscript and Word files so later edits require fresh approval, and kept major open revisions from slipping past argument review.
- Stopped failed `advance` runs from leaving partial project state behind.

## [2.0.0] - 2026-08-08

Adaptive v2 update for Research Route Slim.

### Added

- An adaptive workflow that moves quickly through routine exploration and saves deeper checks for decisions that can harm the paper, cutting commands and elapsed time by more than half in local replays.
- A single-command `advance` step for recording small updates.
- Prose checks for internal filenames, scripts, version labels, telegraphic sentences, and promotional or combative phrasing, plus release checks for Markdown, plain text, LaTeX, and Word exports.
- Progressive journal profiling: three full articles for early orientation, ten before submission.
- Structured tracking for claims, release records, risk levels, verification status, open revisions, and author approval, along with dedicated research, venue, prose, release, and submission checkpoints.
- A dry-run migration tool for v1 projects that preserves privacy boundaries; existing v1 projects stayed readable until upgraded.

### Changed

- Grouped deferred checks into two reviews: one for argument and evidence, and one for final release quality.
- Kept the final manuscript separate from research ledgers, reproducibility materials, and internal production notes.

## [1.1.0] - 2026-07-18

Compact prompt edition for Research Route Slim.

### Added

- `research-route-slim`, an 800-word variant built for concise, decision-first responses.
- Public six-scenario evaluation results for the Slim edition (median 16.5/20, zero critical failures).

### Changed

- Updated installation instructions and agent metadata for the Slim variant.

## [1.0.0] - 2026-07-14

Initial release of Research Route.

### Added

- An academic writing skill built around plain Markdown project files so work survives agent switches and long revision cycles.
- A standard-library Python CLI (`route.py`) for project setup, task tracking, claim checks, validation, and handoffs.
- Privacy boundaries for personal researcher notes, target-journal profiling, contribution checks, and bilingual Spanish/English terminology support.
