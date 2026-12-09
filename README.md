# Research Route V3

<p align="center">
  <img src="assets/research-route-banner.png" alt="Research Route V3 — Unscramble research into a publishable paper" width="840">
</p>

**Research Route V3** is a clean-slate, low-token academic paper skill for AI coding agents, designed to produce genuinely publishable papers without administrative bloat.

Built directly from forensic referee audits of four full-length manuscripts across four disciplines and journals (*Quantitative Science Studies*, *Revista Española de Sociología*, *Synthese*, and *Revista Internacional de Sociología*), V3 removes ~90% of V2's file ceremony and redirects that budget into what determines peer-review outcomes: **live journal rules, citation-graph literature depth, honest claim-to-evidence calibration, zero fabricated human identity, and an independent clean-room referee pass.**

## What Changed in V3 (Clean Cut)

- **~6–8 project files instead of ~115:** replaces `work-items/`, POSIX lockfiles, 30–40 half-empty source cards, 10 verbose venue essays, and dual `ROUTE.md`/`HANDOFF.md` state with `BRIEF.md`, `VENUE.json`, `SOURCES.md`, `library.bib`, `manuscript/paper.md`, `REFEREE.md`, and `release/`.
- **Interactive pace selector at startup:** every new project lets you choose your rhythm right away — *Step-by-step (user leads)*, *Guided pilot (skill leads with 3 high-value checkpoints)*, or *Autonomous draft* (runs end-to-end with explicit `[PLACEHOLDER: ...]` tags and `DRAFT — PENDING HUMAN REVIEW` status, never inventing fake authors, ORCIDs, grants, or approvals).
- **Zero-dependency scientific linter & exporter (`skills/research-route/scripts/check.py`):** pure standard-library Python (885 LOC vs. V2's 2,815-line `route.py`). Validates live `VENUE.json` compliance (word caps, abstract caps, keyword count & title overlap, section numbering, bibliography depth, double-blind XML scrubbing), closes the `abstract_only` core-interlocutor loophole, catches anachronistic citations, validates ORCID ISO 7064 check digits (blocking invalid IDs and Josiah Carberry), checks section cross-references and Chicago footnotes cleanly, supports optional `--live` DOI/retraction/ORCID/repo checks, and exports blinded `.docx`/`.tex` via `pandoc`.
- **Genre-adaptive substantive checks (`skills/research-route/references/substantive-checks.md`):** loads only the short checklist matching what the paper actually does (conceptual/humanities, empirical/mixed-methods, modeling/simulation/benchmark, or literature review).
- **Real clean-room adversarial referee (`skills/research-route/references/clean-room-referee.md`):** replaces same-context simulated reviews with a fresh, isolated subagent that checks missing canonical literature live, runs one real empirical/code/query stress test when applicable, and audits live journal desk-reject rules.
- **One-command `skills.sh` discovery:** packaged under `skills/research-route/` so it installs directly with `npx skills add nestorfernando3/research-route`.

See [CHANGELOG.md](CHANGELOG.md) for the complete version history from v1.0.0 through v3.0.0. V2 Slim remains archived on branch `codex/research-route-slim` and tag `v2.1.0`.

## Project Layout Created by `check.py init`

```text
<project-root>/
├── BRIEF.md             # Question, thesis, honest genre, refutation condition, mode, deviations log
├── VENUE.json           # Live official journal guidelines + 3–5 article calibration sample
├── SOURCES.md           # Single compact source table + verified quotes only where quoted
├── library.bib          # 1:1 BibTeX library
├── manuscript/
│   └── paper.md         # Living manuscript (with clean disclosures block for --blind export)
├── analysis/            # Optional: code/data/screening logs if empirical
├── REFEREE.md           # Clean-room adversarial referee report
└── release/             # Exported .docx / .tex / .bib artifacts
```

## CLI Quick Reference

```bash
# 1. Initialize a new project outside the skill folder
python3 skills/research-route/scripts/check.py init /path/to/my-paper \
  --title "Working Title" --language es --mode guided --venue "Target Journal"

# 2. Run the scientific & editorial linter (add --live for DOI/retraction/ORCID/URL checks)
python3 skills/research-route/scripts/check.py audit /path/to/my-paper --mode draft --live

# 3. Export clean blinded DOCX/TeX (requires pandoc) and audit the compiled DOCX
python3 skills/research-route/scripts/check.py export /path/to/my-paper --blind --to docx,tex
python3 skills/research-route/scripts/check.py audit /path/to/my-paper --artifact release/manuscript.docx --mode submission
```

## Requirements

- **Python 3.11+** (standard library only; zero third-party Python dependencies).
- **`pandoc`** (optional, required only for `check.py export` to compile `.docx` / `.tex`).

## Installation

### Quick Install (`skills.sh` CLI)

```bash
npx skills add nestorfernando3/research-route
```

### Manual Clone & Symlink

Clone the repository once into a stable local folder, then symlink the full `skills/research-route/` directory into the skill path for each agent harness you use.

```bash
mkdir -p ~/.local/share
git clone https://github.com/nestorfernando3/research-route.git ~/.local/share/research-route
```

#### Universal (`~/.agents/skills`) & Antigravity

```bash
mkdir -p ~/.agents/skills ~/.gemini/config/skills
if [ ! -e ~/.agents/skills/research-route ] && [ ! -L ~/.agents/skills/research-route ]; then
  ln -s ~/.local/share/research-route/skills/research-route ~/.agents/skills/research-route
fi
if [ ! -e ~/.gemini/config/skills/research-route ] && [ ! -L ~/.gemini/config/skills/research-route ]; then
  ln -s ~/.agents/skills/research-route ~/.gemini/config/skills/research-route
fi
```

#### Claude Code

```bash
mkdir -p ~/.claude/skills
if [ ! -e ~/.claude/skills/research-route ] && [ ! -L ~/.claude/skills/research-route ]; then
  ln -s ~/.local/share/research-route/skills/research-route ~/.claude/skills/research-route
fi
```

#### Codex

```bash
mkdir -p ~/.codex/skills
if [ ! -e ~/.codex/skills/research-route ] && [ ! -L ~/.codex/skills/research-route ]; then
  ln -s ~/.local/share/research-route/skills/research-route ~/.codex/skills/research-route
fi
```

#### OpenCode

```bash
mkdir -p ~/.config/opencode/skills
if [ ! -e ~/.config/opencode/skills/research-route ] && [ ! -L ~/.config/opencode/skills/research-route ]; then
  ln -s ~/.local/share/research-route/skills/research-route ~/.config/opencode/skills/research-route
fi
```

### One-Prompt Install for Any Agent

> Install Research Route V3 with `npx skills add nestorfernando3/research-route`, or clone `https://github.com/nestorfernando3/research-route.git` into `~/.local/share/research-route` and symlink the full `skills/research-route/` directory into this harness's `research-route` skill path. Do not copy only `SKILL.md`; `references/`, `agents/`, and `scripts/` must stay available. Leave any existing install untouched unless I ask you to replace it.

## Testing

```bash
python3 -m unittest discover -s tests -v
python3 skills/research-route/scripts/check.py --help
```

## Limits

- Research Route V3 does not guarantee peer-review acceptance, publication, or novelty.
- It does not fabricate unread sources, page locators, empirical results, author names, affiliations, ORCIDs, grant numbers, or author approvals.
- It does not bypass journal policies, paywalls, or the human author's intellectual and ethical responsibility.

## Brand & Design System

Brand guidelines, light/dark CSS tokens, and visual assets (`assets/research-route-logo.png`, `assets/research-route-mark.png`, `assets/research-route-banner.png`, `assets/research-route-hero.png`) are documented in [`docs/design-system.md`](docs/design-system.md) and [`docs/design-tokens.css`](docs/design-tokens.css).
