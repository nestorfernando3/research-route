#!/usr/bin/env python3
"""Research Route V3 — lean scientific/editorial linter and exporter (stdlib only)."""

from __future__ import annotations

import argparse
from dataclasses import asdict, dataclass
from datetime import date, datetime, timezone
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from xml.etree import ElementTree
import zipfile


SKILL_DIR = Path(__file__).resolve().parent.parent
ALLOWED_MODES = ("step-by-step", "guided", "autonomous")
FULL_ACCESS = {"full_text", "full text", "primary", "primary material", "dataset"}
RESTRICTED_ACCESS = {"abstract_only", "abstract", "metadata", "excerpt"}
CORE_ROLES = {"core_interlocutor", "interlocutor_clave", "core", "decisive"}
KNOWN_DUMMY_ORCIDS = {"0000-0002-1825-0097"}  # Josiah Carberry (ORCID test record)

ORCID_RE = re.compile(r"\b(\d{4}-\d{4}-\d{4}-\d{3}[\dX])\b", re.IGNORECASE)
FAKE_EMAIL_RE = re.compile(
    r"\b[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9.-]+\.example|example\.(?:com|org|net))\b",
    re.IGNORECASE,
)
PLACEHOLDER_RE = re.compile(r"\[(PLACEHOLDER|BLOCKED)(?::[^\]]*)?\]")
INTERNAL_LEAK_RE = re.compile(
    r"(?:\b(?:BRIEF\.md|VENUE\.json|SOURCES\.md|REFEREE\.md|ROUTE\.md|HANDOFF\.md|"
    r"check\.py|route\.py|rr-\d{3,}|source cards?)\b|`[^`\n]+\.(?:py|json|csv)`)",
    re.IGNORECASE,
)
REPO_URL_RE = re.compile(
    r"https?://(?:github\.com|gitlab\.com|osf\.io)/[A-Za-z0-9_.-]+(?:/[A-Za-z0-9_.-]+)?",
    re.IGNORECASE,
)
EVENT_YEAR_RE = re.compile(
    r"(?:\b(?:in|en|since|desde|after|tras|during|durante|'s)\s+(20\d{2}|19[89]\d)\b|"
    r"\b(20\d{2})\s+(?:acquisition|adquisici[oó]n|release|launch|lanzamiento|reform|"
    r"reforma|update|actualizaci[oó]n|integration|integraci[oó]n|policy|pol[ií]tica|"
    r"resolution|resoluci[oó]n)\b)",
    re.IGNORECASE,
)
YEAR_RANGE_RE = re.compile(r"\b(?:19|20)\d{2}\s*[-–—]\s*(?:19|20)\d{2}\b")
LOCATOR_RE = re.compile(
    r",\s*(?:pp?\.\s*\d+|ch\.?\s*\d+|cap\.?\s*\d+|sec\.?\s*\d+|§\s*\d+|\d+)",
    re.IGNORECASE,
)
WORD_RE = re.compile(
    r"(?:\d+(?:[.,]\d+)*|[A-Za-zÀ-ÖØ-öø-ÿ]+(?:[-'][A-Za-zÀ-ÖØ-öø-ÿ]+)*)"
)


@dataclass(frozen=True)
class Issue:
    severity: str  # "error" | "warning" | "info"
    code: str
    location: str
    message: str


def _norm(text: str) -> str:
    decomposed = unicodedata.normalize("NFKD", text)
    stripped = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    return re.sub(r"\s+", " ", stripped).strip().casefold()


def _word_count(text: str) -> int:
    return len(WORD_RE.findall(text))


def _valid_orcid_checksum(orcid: str) -> bool:
    digits = orcid.replace("-", "").upper()
    if len(digits) != 16 or not digits[:-1].isdigit():
        return False
    total = 0
    for ch in digits[:-1]:
        total = (total + int(ch)) * 2
    remainder = total % 11
    result = (12 - remainder) % 11
    expected = "X" if result == 10 else str(result)
    return digits[-1] == expected


def _strip_frontmatter_and_comments(md: str) -> str:
    text = re.sub(r"\A---\r?\n.*?\r?\n---\r?\n?", "", md, flags=re.DOTALL)
    return re.sub(r"<!--.*?-->", "", text, flags=re.DOTALL)


def _strip_code_blocks(md: str) -> str:
    return re.sub(r"```.*?```", "", md, flags=re.DOTALL)


def _docx_paragraphs(path: Path) -> list[str]:
    with zipfile.ZipFile(path) as zf:
        data = zf.read("word/document.xml")
    root = ElementTree.fromstring(data)
    paragraphs: list[str] = []
    for elem in root.iter():
        if elem.tag.rsplit("}", 1)[-1] == "p":
            runs = [
                node.text or ""
                for node in elem.iter()
                if node.tag.rsplit("}", 1)[-1] == "t"
            ]
            line = "".join(runs).strip()
            if line:
                paragraphs.append(line)
    return paragraphs


def _docx_core_metadata(path: Path) -> dict[str, str]:
    result: dict[str, str] = {}
    with zipfile.ZipFile(path) as zf:
        if "docProps/core.xml" not in zf.namelist():
            return result
        root = ElementTree.fromstring(zf.read("docProps/core.xml"))
    for elem in root.iter():
        tag = elem.tag.rsplit("}", 1)[-1]
        if tag in {"creator", "lastModifiedBy"} and elem.text and elem.text.strip():
            result[tag] = elem.text.strip()
    return result


def _read_artifact_text(path: Path) -> str:
    suffix = path.suffix.lower()
    if suffix == ".docx":
        return "\n\n".join(_docx_paragraphs(path))
    raw = path.read_text(encoding="utf-8")
    if suffix == ".tex":
        no_comments = re.sub(r"(?m)(?<!\\)%.*$", "", raw)
        body = re.split(r"\\begin\{document\}", no_comments, maxsplit=1)[-1]
        body = re.split(r"\\end\{document\}", body, maxsplit=1)[0]
        return re.sub(r"\\[A-Za-z]+\*?(?:\[[^\]]*\])?", " ", body)
    return raw


def _resolve_manuscript_md(root: Path) -> tuple[str, Path | None]:
    paper = root / "manuscript" / "paper.md"
    if paper.is_file():
        return paper.read_text(encoding="utf-8"), paper
    sections_dir = root / "manuscript" / "sections"
    if sections_dir.is_dir():
        parts = sorted(sections_dir.glob("*.md"))
        if parts:
            combined = "\n\n".join(p.read_text(encoding="utf-8") for p in parts)
            return combined, sections_dir
    return "", None


def _extract_title(text: str, suffix: str) -> str:
    if suffix == ".md":
        fm = re.match(r"\A---\r?\n(.*?)\r?\n---", text, flags=re.DOTALL)
        if fm:
            m = re.search(r'(?m)^title:\s*["\']?(.+?)["\']?\s*$', fm.group(1))
            if m:
                return m.group(1).strip()
        m = re.search(r"(?m)^#\s+(.+?)\s*$", _strip_frontmatter_and_comments(text))
        if m:
            return m.group(1).strip()
    elif suffix == ".docx":
        for line in text.splitlines():
            if line.strip():
                return line.strip()
    return ""


def _extract_abstracts(text: str, suffix: str) -> list[tuple[str, str]]:
    clean = _strip_frontmatter_and_comments(text) if suffix == ".md" else text
    found: list[tuple[str, str]] = []
    if suffix == ".md":
        pattern = re.compile(
            r"(?ms)^#{1,3}\s+(Abstract|Resumen)\b[^\n]*\r?\n(.*?)(?=^#{1,3}\s+|\Z)"
        )
        for m in pattern.finditer(clean):
            body = re.split(
                r"(?im)^\s*(?:\*\*)?(?:Keywords|Palabras clave)\s*:?", m.group(2), maxsplit=1
            )[0]
            if body.strip():
                found.append((m.group(1), body.strip()))
    else:
        lines = [ln.strip() for ln in clean.splitlines() if ln.strip()]
        for idx, line in enumerate(lines):
            if re.fullmatch(r"(?:Abstract|Resumen)", line, re.IGNORECASE):
                collected: list[str] = []
                for nxt in lines[idx + 1 :]:
                    if re.match(
                        r"^(?:Keywords|Palabras clave|Abstract|Resumen|Introduction|Introducci[oó]n|\d+\.)\b",
                        nxt,
                        re.IGNORECASE,
                    ):
                        break
                    collected.append(nxt)
                if collected:
                    found.append((line, " ".join(collected)))
    return found


def _extract_keyword_blocks(text: str) -> list[tuple[str, list[str]]]:
    blocks: list[tuple[str, list[str]]] = []
    pattern = re.compile(
        r"(?im)^\s*(?:\*\*)?(Keywords|Palabras clave)(?:\*\*)?\s*:\s*(?:\*\*)?(.+?)\s*$"
    )
    for m in pattern.finditer(text):
        raw = re.sub(r"[*_`]", "", m.group(2)).strip().rstrip(".")
        sep = ";" if ";" in raw else ","
        items = [part.strip() for part in raw.split(sep) if part.strip()]
        blocks.append((m.group(1), items))
    return blocks


def _parse_bibtex(path: Path) -> dict[str, dict[str, str]]:
    if not path.is_file():
        return {}
    text = path.read_text(encoding="utf-8")
    entries: dict[str, dict[str, str]] = {}
    starts = list(re.finditer(r"@([A-Za-z]+)\s*\{\s*([^,\s]+)\s*,", text))
    for i, match in enumerate(starts):
        entry_type = match.group(1).lower()
        if entry_type in {"comment", "preamble", "string"}:
            continue
        key = match.group(2).strip()
        end = starts[i + 1].start() if i + 1 < len(starts) else len(text)
        chunk = text[match.end() : end]
        fields: dict[str, str] = {"_type": entry_type}
        for fm in re.finditer(
            r"(?im)^\s*([A-Za-z_][A-Za-z0-9_-]*)\s*=\s*(?:\{((?:[^{}]|\{[^{}]*\})*)\}|\"([^\"]*)\"|(\d{4}))",
            chunk,
        ):
            fname = fm.group(1).lower()
            val = next(v for v in fm.groups()[1:] if v is not None).strip()
            fields[fname] = val
        entries[key] = fields
    return entries


def _parse_sources_md(path: Path) -> dict[str, dict[str, str]]:
    if not path.is_file():
        return {}
    sources: dict[str, dict[str, str]] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped.startswith("|") or stripped.startswith("|---") or "| citekey" in stripped.lower():
            continue
        cells = [c.strip().strip("`") for c in stripped.strip("|").split("|")]
        if len(cells) < 4 or not cells[0] or set(cells[0]) <= {"-", ":"}:
            continue
        sources[cells[0]] = {
            "doi_or_url": cells[1],
            "access_level": cells[2].lower(),
            "role": cells[3].lower(),
            "notes": cells[4] if len(cells) > 4 else "",
        }
    return sources


def _extract_citations(md: str) -> tuple[set[str], list[tuple[str, str, str, int]]]:
    """Return (all_citekeys, [(citekey, citation_segment, full_line, line_no), ...])."""
    clean = _strip_code_blocks(_strip_frontmatter_and_comments(md))
    all_keys: set[str] = set()
    occurrences: list[tuple[str, str, str, int]] = []
    for line_no, line in enumerate(clean.splitlines(), 1):
        # Bracketed Pandoc citations: [@k1, p. 4; @k2]
        for bm in re.finditer(r"\[([^\[\]]*@[A-Za-z][^\[\]]*)\]", line):
            segment = bm.group(1)
            for part in segment.split(";"):
                km = re.search(r"@([A-Za-z][A-Za-z0-9_:\-]+)", part)
                if km:
                    key = km.group(1)
                    all_keys.add(key)
                    occurrences.append((key, part.strip(), line.strip(), line_no))
        # Narrative Pandoc citations outside brackets (excluding emails)
        outside = re.sub(r"\[[^\[\]]*@[A-Za-z][^\[\]]*\]", " ", line)
        for nm in re.finditer(
            r"(?<![A-Za-z0-9_.\-])@([A-Za-z][A-Za-z0-9_:\-]+)(?!\.[A-Za-z]{2,})",
            outside,
        ):
            key = nm.group(1)
            all_keys.add(key)
            occurrences.append((key, line.strip(), line.strip(), line_no))
        # LaTeX citations
        for lm in re.finditer(r"\\(?:[a-z]*cite[a-z]*)\*?(?:\[[^\]]*\])*\{([^}]+)\}", line):
            for raw_key in lm.group(1).split(","):
                key = raw_key.strip()
                if key:
                    all_keys.add(key)
                    occurrences.append((key, lm.group(0), line.strip(), line_no))
    return all_keys, occurrences


def init_project(root: Path, title: str, language: str, mode: str, venue: str | None) -> Path:
    resolved_root = root.resolve()
    if resolved_root == SKILL_DIR or SKILL_DIR in resolved_root.parents:
        raise ValueError("cannot initialize a paper inside the skill directory")
    if root.exists() and any(root.iterdir()):
        raise FileExistsError(f"destination is not empty: {root}")

    (root / "manuscript").mkdir(parents=True, exist_ok=True)
    today = date.today().isoformat()

    brief = (
        f"---\n"
        f'title: "{title}"\n'
        f'language: "{language}"\n'
        f'mode: "{mode}"\n'
        f'genre: "[PLACEHOLDER: essay | conceptual | empirical | mixed | review]"\n'
        f'status: "in-progress"\n'
        f"---\n\n"
        f"# {title}\n\n"
        f"## Question & working thesis\n\n- Question:\n- Thesis:\n\n"
        f"## Realistic refutation condition\n\n- What concrete evidence or argument would weaken or refute this thesis:\n\n"
        f"## Open decisions & blocks\n\n- None\n\n"
        f"## Post-hoc deviations log (append-only)\n\n- None\n\n"
        f"## Voice & reader notes (optional)\n\n- None\n"
    )
    (root / "BRIEF.md").write_text(brief, encoding="utf-8")

    venue_payload = {
        "venue_name": venue or "[PLACEHOLDER: TARGET JOURNAL]",
        "guidelines_url": None,
        "checked_date": None,
        "min_words": None,
        "max_words": None,
        "word_count_scope": "all_inclusive",
        "max_abstract_words": None,
        "keywords_min": None,
        "keywords_max": None,
        "keywords_allow_title_overlap": True,
        "section_numbering": "allowed",
        "citation_style": None,
        "blind_review": True,
        "typical_ref_median": None,
        "register_notes": "",
        "sample_articles": [],
    }
    (root / "VENUE.json").write_text(
        json.dumps(venue_payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )

    sources = (
        "# Sources\n\n"
        "Allowed `access_level`: `full_text`, `primary`, `dataset`, `abstract_only`.\n"
        "Allowed `role`: `core_interlocutor`, `evidence`, `context`.\n\n"
        "| citekey | doi_or_url | access_level | role | notes |\n"
        "|---|---|---|---|---|\n\n"
        "## Verified quotations\n\n"
        "Record verbatim quotes with exact page/section locators only for passages quoted in the manuscript.\n"
    )
    (root / "SOURCES.md").write_text(sources, encoding="utf-8")
    (root / "library.bib").write_text(f"% Verified BibTeX library (created {today})\n", encoding="utf-8")

    paper = (
        f"---\n"
        f'title: "{title}"\n'
        f'lang: "{language}"\n'
        f"---\n\n"
        f"# {title}\n\n"
        f"## Abstract\n\n[PLACEHOLDER: ABSTRACT]\n\n"
        f"**Keywords:** [PLACEHOLDER: KEYWORDS]\n\n"
        f"## Introduction\n\n[PLACEHOLDER: BODY]\n\n"
        f"<!-- BEGIN DISCLOSURES -->\n"
        f"## Author & Disclosures\n\n"
        f"- Author: [PLACEHOLDER: AUTHOR]\n"
        f"- Affiliation: [PLACEHOLDER: AFFILIATION]\n"
        f"- ORCID: [PLACEHOLDER: ORCID]\n"
        f"- Funding: [PLACEHOLDER: FUNDING]\n"
        f"- Data/Code repository: [PLACEHOLDER: REPOSITORY]\n"
        f"- AI disclosure: [PLACEHOLDER: AI_DISCLOSURE]\n"
        f"<!-- END DISCLOSURES -->\n"
    )
    (root / "manuscript" / "paper.md").write_text(paper, encoding="utf-8")
    return root


def _http_status(url: str, timeout: float = 8.0) -> tuple[int | None, bytes]:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "ResearchRouteV3/3.0 (mailto:research-route@users.noreply.github.com)",
            "Accept": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as err:
        return err.code, b""
    except (urllib.error.URLError, TimeoutError, OSError):
        return None, b""


def _run_live_checks(
    bib: dict[str, dict[str, str]],
    sources: dict[str, dict[str, str]],
    orcids: set[str],
    repo_urls: set[str],
) -> list[Issue]:
    issues: list[Issue] = []
    for key, fields in sorted(bib.items()):
        raw_doi = fields.get("doi", "").strip()
        if not raw_doi:
            continue
        doi = re.sub(r"^https?://(?:dx\.)?doi\.org/", "", raw_doi, flags=re.IGNORECASE)
        encoded = urllib.parse.quote(doi, safe="/")
        status, payload = _http_status(f"https://api.crossref.org/works/{encoded}")
        if status == 200 and payload:
            try:
                msg = json.loads(payload).get("message", {})
                updates = msg.get("updated-by") or []
                is_retracted = any(
                    "retract" in str(u.get("type", "")).lower()
                    or "retract" in str(u.get("label", "")).lower()
                    for u in updates
                )
                note = sources.get(key, {}).get("notes", "").lower()
                if is_retracted and "adverse" not in note and "retract" not in note:
                    issues.append(
                        Issue(
                            "error",
                            "retracted-reference",
                            f"library.bib:{key}",
                            f"DOI {doi} has a Crossref retraction notice and is not marked as an adverse control",
                        )
                    )
            except (json.JSONDecodeError, AttributeError):
                pass
        elif status == 404:
            dc_status, _ = _http_status(f"https://api.datacite.org/dois/{encoded}")
            if dc_status != 200:
                issues.append(
                    Issue("error", "unresolved-doi", f"library.bib:{key}", f"DOI {doi} returned 404 on Crossref and DataCite")
                )
        elif status is None:
            issues.append(
                Issue("warning", "live-check-unreachable", f"library.bib:{key}", f"network unavailable while checking DOI {doi}")
            )
            break

    for orcid in sorted(orcids):
        if orcid in KNOWN_DUMMY_ORCIDS or not _valid_orcid_checksum(orcid):
            continue
        status, _ = _http_status(f"https://pub.orcid.org/v3.0/{orcid}")
        if status == 404:
            issues.append(Issue("error", "orcid-not-found", "manuscript", f"ORCID {orcid} returned 404 on pub.orcid.org"))

    for url in sorted(repo_urls):
        status, _ = _http_status(url)
        if status == 404:
            issues.append(Issue("error", "broken-repo-url", "manuscript", f"repository URL returned 404: {url}"))
    return issues


def audit_project(
    root: Path,
    mode: str = "draft",
    artifact_rel: str | None = None,
    live: bool = False,
) -> list[Issue]:
    issues: list[Issue] = []
    if not root.is_dir():
        return [Issue("error", "missing-root", str(root), "project directory does not exist")]

    for req in ("BRIEF.md", "VENUE.json", "SOURCES.md", "library.bib"):
        if not (root / req).is_file():
            issues.append(Issue("error", "missing-file", req, f"required project file is missing: {req}"))

    # Load venue rules
    venue: dict[str, object] = {}
    venue_path = root / "VENUE.json"
    if venue_path.is_file():
        try:
            venue = json.loads(venue_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as err:
            issues.append(Issue("error", "invalid-venue-json", "VENUE.json", f"malformed JSON: {err}"))
    if venue and (not venue.get("guidelines_url") or not venue.get("checked_date")):
        sev = "error" if mode == "submission" else "warning"
        issues.append(
            Issue(sev, "unverified-venue-rules", "VENUE.json", "guidelines_url and checked_date must be recorded from live journal rules")
        )

    # Resolve manuscript text (Markdown source + optional compiled artifact)
    md_text, md_source = _resolve_manuscript_md(root)
    if not md_text and not artifact_rel:
        issues.append(Issue("error", "missing-manuscript", "manuscript/paper.md", "manuscript file not found"))
        return issues

    artifact_path = (root / artifact_rel) if artifact_rel else (md_source if md_source and md_source.is_file() else root / "manuscript" / "paper.md")
    if artifact_rel and not artifact_path.is_file():
        issues.append(Issue("error", "missing-artifact", artifact_rel, f"artifact not found: {artifact_rel}"))
        return issues

    artifact_text = _read_artifact_text(artifact_path) if artifact_path.is_file() else md_text
    artifact_suffix = artifact_path.suffix.lower() if artifact_path.is_file() else ".md"
    artifact_label = artifact_rel or "manuscript/paper.md"

    # 1. Word count & venue hard compliance
    clean_for_words = _strip_frontmatter_and_comments(artifact_text) if artifact_suffix == ".md" else artifact_text
    if venue.get("word_count_scope") == "body_only":
        clean_for_words = re.split(
            r"(?im)^(?:#{1,2}\s+)?(?:References|Referencias|Bibliograf[ií]a|Works Cited)\b",
            clean_for_words,
            maxsplit=1,
        )[0]
    total_words = _word_count(clean_for_words)
    max_words = venue.get("max_words")
    min_words = venue.get("min_words")
    if isinstance(max_words, int) and total_words > max_words:
        issues.append(
            Issue(
                "error",
                "word-limit-exceeded",
                artifact_label,
                f"word count {total_words} exceeds venue limit {max_words} ({venue.get('word_count_scope', 'all_inclusive')})",
            )
        )
    if isinstance(min_words, int) and total_words < min_words:
        issues.append(
            Issue("warning", "word-count-below-min", artifact_label, f"word count {total_words} is below venue minimum {min_words}")
        )

    # 2. Abstract word limit(s)
    max_abs = venue.get("max_abstract_words")
    if isinstance(max_abs, int):
        for label, body in _extract_abstracts(artifact_text, artifact_suffix):
            wc = _word_count(body)
            if wc > max_abs:
                issues.append(
                    Issue("error", "abstract-limit-exceeded", artifact_label, f"{label} has {wc} words (venue max: {max_abs})")
                )

    # 3. Keywords count & title overlap
    title = _extract_title(artifact_text, artifact_suffix)
    norm_title = _norm(title)
    kw_min = venue.get("keywords_min")
    kw_max = venue.get("keywords_max")
    allow_overlap = venue.get("keywords_allow_title_overlap", True)
    for label, kw_list in _extract_keyword_blocks(artifact_text):
        if any(PLACEHOLDER_RE.search(k) for k in kw_list):
            continue
        if isinstance(kw_max, int) and len(kw_list) > kw_max:
            issues.append(Issue("error", "keywords-too-many", artifact_label, f"{label} has {len(kw_list)} items (venue max: {kw_max})"))
        if isinstance(kw_min, int) and len(kw_list) < kw_min:
            issues.append(Issue("error", "keywords-too-few", artifact_label, f"{label} has {len(kw_list)} items (venue min: {kw_min})"))
        if allow_overlap is False and norm_title:
            for kw in kw_list:
                nkw = _norm(kw)
                if nkw and nkw in norm_title:
                    issues.append(
                        Issue("error", "keyword-in-title", artifact_label, f"{label} item '{kw}' repeats words already in the title")
                    )

    # 4. Forbidden section numbering
    if venue.get("section_numbering") == "forbidden":
        for ln_no, line in enumerate(artifact_text.splitlines(), 1):
            if artifact_suffix == ".md" and re.match(r"^#{2,3}\s+\d+(?:\.\d+)*\.?\s+\S", line):
                issues.append(
                    Issue("error", "forbidden-section-numbering", f"{artifact_label}:{ln_no}", f"numbered heading forbidden by venue: {line.strip()}")
                )
            elif artifact_suffix == ".docx" and re.match(r"^\d+(?:\.\d+)*\.?\s+[A-ZÁÉÍÓÚÑ][^\n]{2,160}$", line.strip()):
                issues.append(
                    Issue("error", "forbidden-section-numbering", f"{artifact_label}:{ln_no}", f"numbered heading forbidden by venue: {line.strip()}")
                )

    # 5. Double-blind DOCX XML metadata & body leak check
    if artifact_suffix == ".docx" and venue.get("blind_review") is True:
        leaked_meta = _docx_core_metadata(artifact_path)
        for field, val in leaked_meta.items():
            issues.append(Issue("error", "blind-metadata-leak", artifact_label, f"DOCX docProps/core.xml leaks {field}: {val!r}"))
        if ORCID_RE.search(artifact_text):
            issues.append(Issue("error", "blind-body-leak", artifact_label, "ORCID identifier appears in blinded DOCX body"))

    # 6. Markdown-level checks (citations, sources, access levels, anachronisms, section refs, leaks)
    bib = _parse_bibtex(root / "library.bib")
    sources = _parse_sources_md(root / "SOURCES.md")
    if md_text:
        cited_keys, occurrences = _extract_citations(md_text)
        for key in sorted(cited_keys - set(bib)):
            issues.append(Issue("error", "missing-bib", "library.bib", f"cited key '@{key}' is missing from library.bib"))
        if cited_keys:
            for key in sorted(set(bib) - cited_keys):
                issues.append(Issue("warning", "unused-bib", "library.bib", f"BibTeX entry '{key}' is never cited in manuscript"))
        elif bib:
            issues.append(
                Issue("info", "rendered-citations", "manuscript/paper.md", "no raw @citekey tokens found; assuming already-rendered citations")
            )

        ref_median = venue.get("typical_ref_median")
        if isinstance(ref_median, (int, float)) and ref_median >= 10 and len(cited_keys) < 0.5 * ref_median:
            issues.append(
                Issue(
                    "warning",
                    "thin-bibliography",
                    "library.bib",
                    f"manuscript cites {len(cited_keys)} works vs. venue median {ref_median} (<50%)",
                )
            )

        # Access-level gate directly on manuscript citations
        flagged_core: set[str] = set()
        for key, segment, full_line, ln_no in occurrences:
            src = sources.get(key)
            if src is None:
                continue
            acc = src["access_level"]
            role = src["role"]
            if acc in RESTRICTED_ACCESS or (acc and acc not in FULL_ACCESS):
                if role in CORE_ROLES and key not in flagged_core:
                    flagged_core.add(key)
                    issues.append(
                        Issue(
                            "error",
                            "abstract-core-interlocutor",
                            f"manuscript/paper.md:{ln_no}",
                            f"core interlocutor '@{key}' has access_level '{acc}'; full text is required before rebutting or anchoring claims",
                        )
                    )
                if LOCATOR_RE.search(segment):
                    issues.append(
                        Issue(
                            "error",
                            "abstract-locator",
                            f"manuscript/paper.md:{ln_no}",
                            f"page/section locator cited for '@{key}' despite access_level '{acc}'",
                        )
                    )
                if re.search(r'["«“][^"»”]{8,}["»”]', full_line):
                    issues.append(
                        Issue(
                            "error",
                            "abstract-quotation",
                            f"manuscript/paper.md:{ln_no}",
                            f"verbatim quotation on line citing '@{key}' despite access_level '{acc}'",
                        )
                    )

        # Anachronistic citation check
        body_clean = _strip_code_blocks(_strip_frontmatter_and_comments(md_text))
        for ln_no, line in enumerate(body_clean.splitlines(), 1):
            if line.strip().startswith("#"):
                continue
            no_ranges = YEAR_RANGE_RE.sub(" ", line)
            for sentence in re.split(r"(?<=[.!?])\s+", no_ranges):
                ev_years = [int(g) for m in EVENT_YEAR_RE.finditer(sentence) for g in m.groups() if g]
                if not ev_years:
                    continue
                s_keys = [m.group(1) for m in re.finditer(r"@([A-Za-z][A-Za-z0-9_:\-]+)", sentence)]
                pub_years = [
                    int(bib[k]["year"])
                    for k in s_keys
                    if k in bib and re.fullmatch(r"\d{4}", bib[k].get("year", ""))
                ]
                if pub_years and max(pub_years) < max(ev_years):
                    issues.append(
                        Issue(
                            "warning",
                            "anachronistic-citation",
                            f"manuscript/paper.md:{ln_no}",
                            f"sentence references year {max(ev_years)} but latest cited work is {max(pub_years)} ({', '.join(s_keys)})",
                        )
                    )

        # Section cross-reference check (catches off-by-one numbering)
        numbered = {
            int(m.group(1))
            for m in re.finditer(r"(?m)^##\s+(\d+)\.?\s+\S", body_clean)
        }
        if numbered:
            for ln_no, line in enumerate(body_clean.splitlines(), 1):
                if line.strip().startswith("#"):
                    continue
                for m in re.finditer(r"\b(?:Section|Secci[oó]n)\s+(\d+)\b", line):
                    sec_num = int(m.group(1))
                    if sec_num not in numbered:
                        issues.append(
                            Issue(
                                "error",
                                "invalid-section-ref",
                                f"manuscript/paper.md:{ln_no}",
                                f"references Section {sec_num}, but numbered headings are {sorted(numbered)}",
                            )
                        )

        # Internal pipeline leak detector (ignores Markdown footnotes [^1]: cleanly!)
        for ln_no, line in enumerate(body_clean.splitlines(), 1):
            stripped = line.strip()
            if not stripped or stripped.startswith("#") or stripped.startswith("[^"):
                continue
            if INTERNAL_LEAK_RE.search(line):
                issues.append(
                    Issue(
                        "error",
                        "internal-leak",
                        f"manuscript/paper.md:{ln_no}",
                        f"internal pipeline filename or ID leaked into manuscript prose: {stripped[:90]}",
                    )
                )

    # 7. Identity, ORCID ISO 7064, fake email, and placeholder hygiene
    scan_text = artifact_text + ("\n" + (root / "BRIEF.md").read_text(encoding="utf-8") if (root / "BRIEF.md").is_file() and not artifact_rel else "")
    found_orcids: set[str] = set()
    for m in ORCID_RE.finditer(scan_text):
        orcid = m.group(1).upper()
        found_orcids.add(orcid)
        if orcid in KNOWN_DUMMY_ORCIDS:
            issues.append(Issue("error", "dummy-orcid", artifact_label, f"ORCID {orcid} is the known fake test persona (Josiah Carberry)"))
        elif not _valid_orcid_checksum(orcid):
            issues.append(Issue("error", "invalid-orcid", artifact_label, f"ORCID {orcid} fails ISO 7064 Mod 11-2 checksum"))

    for m in FAKE_EMAIL_RE.finditer(scan_text):
        issues.append(Issue("error", "fake-email-domain", artifact_label, f"reserved fake email domain found: {m.group(0)}"))

    placeholders = sorted(set(m.group(0) for m in PLACEHOLDER_RE.finditer(artifact_text)))
    for token in placeholders:
        if mode == "submission":
            code = "unresolved-block" if token.startswith("[BLOCKED") else "unresolved-placeholder"
            issues.append(Issue("error", code, artifact_label, f"{token} must be resolved before submission"))
        else:
            issues.append(Issue("info", "draft-placeholder", artifact_label, f"honest placeholder retained for draft mode: {token}"))

    # 8. Optional live network checks
    if live:
        repo_urls = set(REPO_URL_RE.findall(artifact_text))
        issues.extend(_run_live_checks(bib, sources, found_orcids, repo_urls))

    return issues


def _blind_markdown(md: str) -> str:
    # Strip author metadata from YAML frontmatter if present
    blinded = re.sub(
        r"(?m)^author:\s*.*(?:\r?\n(?:[ \t]+-.*))*$",
        "",
        md,
    )
    blinded = re.sub(
        r"<!--\s*BEGIN DISCLOSURES\s*-->.*?<!--\s*END DISCLOSURES\s*-->",
        "[Author information and disclosures redacted for double-blind review.]",
        blinded,
        flags=re.DOTALL | re.IGNORECASE,
    )
    blinded = re.sub(
        r"(?ms)^##\s+(?:Disclosures|Declaraciones|Acknowledgments|Agradecimientos|Author(?:\s+Information)?)\b.*?(?=^##\s+|\Z)",
        "",
        blinded,
    )
    return blinded


def _scrub_docx_core_xml(docx_path: Path) -> None:
    tmp_path = docx_path.with_suffix(".scrub.tmp")
    with zipfile.ZipFile(docx_path, "r") as zin, zipfile.ZipFile(tmp_path, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if item.filename == "docProps/core.xml":
                root = ElementTree.fromstring(data)
                for elem in root.iter():
                    tag = elem.tag.rsplit("}", 1)[-1]
                    if tag in {"creator", "lastModifiedBy", "description", "subject"}:
                        elem.text = ""
                data = ElementTree.tostring(root, encoding="utf-8", xml_declaration=True)
            zout.writestr(item, data)
    tmp_path.replace(docx_path)


def export_project(root: Path, blind: bool, formats: list[str], out_dir: str) -> dict[str, object]:
    pandoc = shutil.which("pandoc")
    if not pandoc:
        raise RuntimeError("pandoc is required for export (install pandoc or export manually)")
    md_text, _ = _resolve_manuscript_md(root)
    if not md_text:
        raise FileNotFoundError("manuscript/paper.md not found")

    release_dir = root / out_dir
    release_dir.mkdir(parents=True, exist_ok=True)
    export_md = _blind_markdown(md_text) if blind else md_text
    bib_path = root / "library.bib"
    has_bib = bib_path.is_file() and bool(_parse_bibtex(bib_path))

    written: list[str] = []
    docx_words: int | None = None
    with tempfile.NamedTemporaryFile("w", suffix=".md", encoding="utf-8", delete=False) as tf:
        tf.write(export_md)
        temp_md = Path(tf.name)
    try:
        for fmt in formats:
            ext = fmt.strip().lower()
            if ext not in {"docx", "tex"}:
                raise ValueError(f"unsupported export format: {fmt}")
            out_file = release_dir / f"manuscript.{ext}"
            cmd = [pandoc, str(temp_md), "-o", str(out_file)]
            if has_bib:
                cmd.extend(["--citeproc", "--bibliography", str(bib_path)])
            if ext == "tex":
                cmd.append("--standalone")
            res = subprocess.run(cmd, capture_output=True, text=True)
            if res.returncode != 0:
                raise RuntimeError(f"pandoc failed for {ext}: {res.stderr.strip()}")
            if ext == "docx":
                if blind:
                    _scrub_docx_core_xml(out_file)
                docx_words = _word_count(_read_artifact_text(out_file))
            written.append(out_file.relative_to(root).as_posix())
    finally:
        temp_md.unlink(missing_ok=True)

    if bib_path.is_file():
        shutil.copy2(bib_path, release_dir / "library.bib")
        written.append((release_dir / "library.bib").relative_to(root).as_posix())

    placeholders = sorted(set(m.group(0) for m in PLACEHOLDER_RE.finditer(export_md)))
    return {
        "status": "DRAFT" if placeholders else "READY",
        "blinded": blind,
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "docx_word_count": docx_words,
        "remaining_placeholders": placeholders,
        "files": written,
    }


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="check.py", description="Research Route V3 scientific linter & exporter")
    sub = parser.add_subparsers(dest="command", required=True)

    p_init = sub.add_parser("init", help="initialize a lean V3 paper workspace")
    p_init.add_argument("root", type=Path)
    p_init.add_argument("--title", required=True)
    p_init.add_argument("--language", default="es")
    p_init.add_argument("--mode", choices=ALLOWED_MODES, default="guided")
    p_init.add_argument("--venue")

    p_audit = sub.add_parser("audit", help="run scientific, venue, bibliographic, and identity checks")
    p_audit.add_argument("root", type=Path)
    p_audit.add_argument("--mode", choices=("draft", "submission"), default="draft")
    p_audit.add_argument("--artifact", help="project-relative path to compiled artifact (.docx/.tex/.md)")
    p_audit.add_argument("--live", action="store_true", help="verify DOIs, retractions, ORCIDs, and repo URLs online")
    p_audit.add_argument("--json", action="store_true")

    p_exp = sub.add_parser("export", help="compile clean DOCX/TeX release artifacts via pandoc")
    p_exp.add_argument("root", type=Path)
    p_exp.add_argument("--blind", action="store_true", help="strip disclosures and scrub DOCX XML author metadata")
    p_exp.add_argument("--to", default="docx,tex", help="comma-separated formats: docx,tex")
    p_exp.add_argument("--out", default="release", help="output directory relative to project root")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = _build_parser().parse_args(argv)
    try:
        if args.command == "init":
            init_project(args.root, args.title, args.language, args.mode, args.venue)
            print(f"Initialized Research Route V3 workspace at {args.root}")
            return 0
        if args.command == "audit":
            issues = audit_project(args.root, args.mode, args.artifact, args.live)
            if args.json:
                print(json.dumps([asdict(i) for i in issues], indent=2, ensure_ascii=False))
            else:
                if not issues:
                    print(f"PASS ({args.mode}): 0 issues")
                for i in issues:
                    print(f"[{i.severity.upper()}] {i.location}: {i.code}: {i.message}")
            return 1 if any(i.severity == "error" for i in issues) else 0
        if args.command == "export":
            fmts = [f for f in args.to.split(",") if f.strip()]
            summary = export_project(args.root, args.blind, fmts, args.out)
            print(json.dumps(summary, indent=2, ensure_ascii=False))
            return 0
    except (FileExistsError, FileNotFoundError, RuntimeError, ValueError) as err:
        print(f"error: {err}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
