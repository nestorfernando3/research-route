# Research Route V3

<p align="center">
  <img src="assets/research-route-logo.png" alt="Research Route logo" width="720">
</p>

**Research Route V3** is a clean-slate, low-token academic paper skill designed to produce genuinely publishable papers without administrative bloat.

Built directly from forensic referee audits of four full-length papers across four disciplines and journals (*Quantitative Science Studies*, *Revista Española de Sociología*, *Synthese*, and *Revista Internacional de Sociología*), V3 removes ~90% of V2's file ceremony and redirects that budget into what actually determines peer-review outcomes: **live journal rules, citation-graph literature depth, honest claim-to-evidence calibration, zero fabricated human identity, and an independent clean-room referee pass.**

## What Changed in V3 (Clean Cut)

- **~6–8 project files instead of ~115:** replaces `work-items/`, POSIX lockfiles, 30–40 half-empty source cards, 10 verbose venue essays, and dual `ROUTE.md`/`HANDOFF.md` state with `BRIEF.md`, `VENUE.json`, `SOURCES.md`, `library.bib`, `manuscript/paper.md`, `REFEREE.md`, and `release/`.
- **Interactive pace selector at startup:** every new project lets you pick your rhythm right away — *Step-by-step (user leads)*, *Guided pilot (skill leads with 3 high-value checkpoints)*, or *Autonomous draft* (runs end-to-end with explicit `[PLACEHOLDER: ...]` markers and `DRAFT` status, never inventing fake authors, ORCIDs, grants, or approvals).
- **Zero-dependency scientific linter & exporter (`scripts/check.py`):** pure standard-library Python (~70% smaller than V2's 2,815-line `route.py`). Validates live `VENUE.json` compliance (word caps, abstract caps, keyword count & title overlap, section numbering, bibliography depth, double-blind XML scrubbing), closes the `abstract_only` core-interlocutor loophole, catches anachronistic citations, validates ORCID ISO 7064 check digits (blocking invalid IDs and Josiah Carberry), checks section cross-references and Chicago footnotes cleanly, and compiles `.docx`/`.tex` via `pandoc`.
- **Real Clean-Room Adversarial Referee:** replaces same-context simulated reviews with a fresh, isolated subagent (`references/clean-room-referee.md`) that verifies missing canonical literature, runs an empirical/data/query stress test when applicable, and checks live journal submission rules.

## Project Layout Created by `check.py init`

```text
<project-root>/
├── BRIEF.md             # Question, thesis, honest genre, falsifier, mode, deviations log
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
python3 research-route/scripts/check.py init /path/to/my-paper \
  --title "Working Title" --language es --mode guided

# 2. Run the scientific & editorial linter (add --live for DOI/retraction/ORCID/URL checks)
python3 research-route/scripts/check.py audit /path/to/my-paper --mode draft --live

# 3. Export clean blinded DOCX/TeX (requires pandoc) and audit the compiled DOCX
python3 research-route/scripts/check.py export /path/to/my-paper --blind --to docx,tex
python3 research-route/scripts/check.py audit /path/to/my-paper --artifact release/manuscript.docx --mode submission
```

## Installation

Clone the `research-route-v3` branch into a stable local folder and symlink `research-route/` into your agent's skill directory:

```bash
mkdir -p ~/.local/share
git clone --branch research-route-v3 https://github.com/nestorfernando3/research-route.git ~/.local/share/research-route-v3

# Claude Code
mkdir -p ~/.claude/skills
ln -s ~/.local/share/research-route-v3/research-route ~/.claude/skills/research-route-v3

# Codex
mkdir -p ~/.codex/skills
ln -s ~/.local/share/research-route-v3/research-route ~/.codex/skills/research-route-v3
```

## Testing

```bash
python3 -m unittest discover -s tests -v
```
