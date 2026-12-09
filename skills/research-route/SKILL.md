---
name: research-route
description: Use for academic papers, journal articles, and publication-bound essays requiring real literature grounding, live journal compliance, honest claim-to-evidence calibration, and an independent clean-room referee pass. Adapts pace to the user (step-by-step, guided pilot, or autonomous draft) while keeping project state minimal. Do not activate for isolated proofreading, quick summaries, or standalone citation formatting unless the user names Research Route.
metadata:
  version: "3.0.0"
---

# Research Route V3

Produce a defensible, publishable paper with minimal file and token overhead: verify journal rules and literature live, match claims honestly to evidence, never fabricate human identity or unread sources, and pressure-test the draft in a clean-room referee pass.

## 0. Start or resume — choose the mode first

Never initialize a project inside this skill directory; use an external `<root>`.

- **New paper:** Before heavy work, ask the user once how they want to run the session:
  1. **Step-by-step (user leads):** present 2–3 concrete options at each turn and wait before advancing.
  2. **Guided pilot (skill leads, recommended):** drive the route proactively and pause at **3 checkpoints** — (1) scope, venue, and missing PDFs; (2) argument/findings skeleton before drafting full prose; (3) clean-room referee report and real author data before final export.
  3. **Autonomous draft:** run end-to-end without pausing, put explicit `[PLACEHOLDER: ...]` tags for all missing author, affiliation, ORCID, funding, and repository fields, and label the output `DRAFT — PENDING HUMAN REVIEW`.
- **Resuming:** Read only `BRIEF.md` and `VENUE.json` first. Offer to switch pace if the user asks.

Initialize a new workspace in one command (creates `BRIEF.md`, `VENUE.json`, `SOURCES.md`, `library.bib`, and `manuscript/paper.md`):

```bash
python3 <skill-dir>/scripts/check.py init <root> --title "<title>" --language <lang> --mode <step-by-step|guided|autonomous>
```

Keep project state to these core files (+ optional `analysis/` if empirical, `REFEREE.md`, and `release/`). Do not create ticket folders, lockfiles, or per-source stub files.

## 1. Frame & live venue rules (`BRIEF.md`, `VENUE.json`)

- Define the question, working thesis, honest genre label (essay, conceptual/theoretical, empirical, mixed, or review — never claim "systematic review" or "explanatory mixed methods" unless actually executed), and a realistic condition that would refute or narrow the thesis.
- Fetch the target journal's **live official author-guidelines page** and record exact rules in `VENUE.json` (`guidelines_url`, `checked_date`, word cap + whether references/tables count, abstract word cap, keyword count and title-overlap rule, section numbering rule, citation style, blinding rule, and typical reference median). If a rule cannot be fetched live, mark it `null` and flag it — never guess from memory.
- Inspect **3–5 recent representative articles** from the journal (not 10 long reports) to calibrate typical bibliography depth, opening moves, and register sobriety. Record concise notes inside `VENUE.json`.
- *Done when:* `BRIEF.md` states question, thesis, honest genre, and realistic refutation condition; `VENUE.json` holds live-checked limits (or explicit nulls).

## 2. Literature by citation graph (`SOURCES.md`, `library.bib`)

- Avoid the open-access streetlight effect: combine direct search with **citation-graph snowballing** (who the seed works and the target journal's own articles actually cite) plus regional/non-English databases whenever the topic requires them (e.g., SciELO, Redalyc, Dialnet for Ibero-American work).
- Log every cited work in `SOURCES.md`'s single table with real `access_level` (`full_text | primary | dataset | abstract_only`) and `role` (`core_interlocutor | evidence | context`). Record verbatim quotations with exact page/section locators **only** for passages you actually quote.
- **Hard access rule:** Never rebut in detail, quote verbatim, cite page locators, or anchor your central concept on an `abstract_only` source. If a `core_interlocutor` is paywalled, ask the user for the PDF or narrow the claim (in autonomous mode, mark `[BLOCKED: full text required for <citekey>]` and do not pretend to have read it).
- *Checkpoint 1 (guided / step-by-step):* confirm `BRIEF.md`, `VENUE.json`, core interlocutors, and any paywalled PDFs needed from the user.

## 3. Adaptive substance check

Read `references/substantive-checks.md` and apply **only** the short block matching what this paper genuinely does. Keep methodology proportional to the paper — clarity and intellectual honesty beat gratuitous numbers. Record any post-hoc adjustment to a rule, sample, or coding choice openly in `BRIEF.md`'s deviations log; never present post-hoc changes as pre-specified.

- *Checkpoint 2 (guided / step-by-step):* confirm the refined thesis, key evidence/arguments, and section plan **before** drafting full-length prose.

## 4. Draft & scientific lint (`manuscript/paper.md`, `check.py`)

- Draft directly into clean, continuous academic prose matched to the venue's sober register and the user's voice (adapt to any user-supplied voice guide without forcing an interview). Keep arguments concrete and avoid combative slogans, inflated emphasis, internal filenames/scripts, and overclaimed significance. Split into `manuscript/sections/` only if length (>6,000 words) makes modular editing cleaner.
- **Zero fake humans:** Never invent author names, affiliations, ORCIDs, emails, grant numbers, repository URLs, or author approvals. Leave explicit `[PLACEHOLDER: ...]` tags until the real author provides them. Keep sensitive or private personal notes outside the project root.
- Run the scientific linter and fix every blocking error before review:

```bash
python3 <skill-dir>/scripts/check.py audit <root> --mode draft --live
```

## 5. Clean-room adversarial referee (`REFEREE.md`) & export

- Launch a **fresh, isolated subagent** (clean context — zero conversation history, no `BRIEF.md` rationalizations) with `references/clean-room-referee.md` plus **only** `manuscript/paper.md`, `VENUE.json`, `SOURCES.md`, `library.bib`, and `analysis/` (if present). Save its report to `REFEREE.md`.
- Triage and fix substantive, bibliographic, and venue defects (or escalate to the user if a fix requires new data, a thesis change, or a paywalled PDF). Re-run `check.py audit`.
- Export clean submission or draft artifacts (`release/manuscript.docx`, `.tex`, `library.bib`, scrubbed XML metadata when double-blind):

```bash
python3 <skill-dir>/scripts/check.py export <root> --blind --to docx,tex
python3 <skill-dir>/scripts/check.py audit <root> --artifact release/manuscript.docx --mode <draft|submission>
```

- *Checkpoint 3:* report the intellectual result first, then `REFEREE.md`'s verdict and fixes, any remaining `[PLACEHOLDER]` or `[BLOCKED]` items, and the exact next action. Only run `--mode submission` once the real human supplies real identity data and approves the exact version.
