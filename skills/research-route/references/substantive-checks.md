# Substantive Checks (Adaptive by Genre)

Read **only** the block matching what this paper genuinely does. Skip anything irrelevant — the goal is intellectual honesty and publishable rigor, not forced quantification.

## A. Conceptual, Theoretical, or Humanities Paper

- **Canonical interlocutors:** Check via citation trails and the target journal's own archive that the 3–5 most obvious predecessors or rivals are engaged directly, not bypassed because they sit behind a paywall.
- **Primary vs. secondary integrity:** Verify every primary quotation verbatim against a reliable edition and cite standard locators (pages/sections/chapters, not unstable web-scrape paragraph numbers). Never rely on a secondary paraphrase for a concept central to your thesis.
- **Own-case consistency:** Test whether any example you analyze actually undermines your headline claim (e.g., claiming failures are undiagnosable while citing a case where researchers localized the failure). Narrow the claim if it does.
- **Realizable refutation:** State a concrete, achievable finding or counterexample that would genuinely weaken your thesis. Do not make the falsifier logically impossible, and do not absorb the strongest version of a rival view as "confirmation."
- **Restrained register:** Replace imperatives ("Watch how...", "Notice..."), combat verbs ("destroys", "shattered"), and dramatic one-line punches with crisp analytical argument suited to peer review.

## B. Empirical, Quantitative, or Mixed-Methods Paper

- **Raw-data sanity before modeling:** Inspect per-unit trajectories, distributions, missingness, and top-5 outliers before fitting models or writing headline numbers. Audit any sudden jump (>3x year-on-year or single-unit dominance) against the primary source.
- **Mechanism-to-measure alignment:** Verify that your predictor mechanically affects your outcome (e.g., outgoing metadata deposited by a journal does not directly create incoming citations unless routed through a shared citing circuit), and check cohort, age, and coverage confounders.
- **Honest uncertainty:** Never present a non-significant point estimate (`p > 0.05` or wide CI crossing zero) as a "maximum", "ceiling", or "proof". Report the interval alongside the point estimate, and check rounding consistency between abstract, prose, and tables.
- **Mixed-methods honesty:** Label a study "explanatory mixed methods" only if the qualitative strand actually investigates the quantitative patterns or deviant cases. If the qualitative strand analyzes separate documents, call it a quantitative study with complementary documentary analysis.
- **Coding transparency:** If assigning scores or categories to texts/policies, define the criteria clearly, quote the anchoring passage per judgment, and avoid comparing incompatible document genres as if they had identical authority.

## C. Modeling, Simulation, or Benchmark Paper

- **Non-tautological inference:** Distinguish what follows arithmetically from author-chosen inputs from what is genuinely discovered. Do not report hypothesis-test `p`-values or Cohen's `d` over synthetic Monte Carlo replicates as empirical evidence; report analytic expectations, Monte Carlo SEs, and global parameter sensitivity.
- **Grounded calibration & units:** Map every key parameter to a documented source and define every time/scale unit (never leave an abstract unit like "wave" untranslated into weeks, months, or years).
- **Unconfounded comparisons:** When comparing System A vs. System B, verify that only the claimed architectural factor varies — or run a 2x2 factorial ablation separating coverage from matching/algorithmic logic.
- **Non-trivial benchmarks & honest logging:** Build negative controls from realistic messy inputs (not exact synthetic copies), report exact confidence intervals for small cells, and log any post-hoc rule revision openly in `BRIEF.md` rather than claiming pre-specification.

## D. Literature Review (Systematic, Scoping, or Critical)

- **Genre honesty first:** Only use the label "systematic review" and PRISMA if searches are reproducible with exact queries, live hit counts, explicit truncation/filter criteria, and an archived record-level screening log with exclusion reasons. Otherwise, write an honest **critical or narrative review** without PRISMA theater.
- **Database parity:** Ensure the databases searched actually cover the languages, regions, and disciplines your question addresses (never diagnose exclusion of a regional literature while searching only global English-skewed indexes).
- **Corpus-to-question alignment:** Every included study must directly address the research question; remove off-topic padding.
- **Method-to-number alignment:** Do not invoke reflexive thematic analysis (which rejects frequency-as-importance) while presenting decimal percentages from a single coder as structural "proof". Define deviant cases against an explicit prior expectation, not by running a special search solely to manufacture a percentage.
