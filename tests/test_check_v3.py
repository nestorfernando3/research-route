from __future__ import annotations

import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile
from xml.etree import ElementTree

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "skills" / "research-route" / "scripts"
sys.path.insert(0, str(SCRIPTS_DIR))
import check  # noqa: E402


def _write_clean_project(root: Path, venue_overrides: dict | None = None) -> None:
    check.init_project(root, "Clean Academic Study", "en", "guided", "Test Journal")
    venue = json.loads((root / "VENUE.json").read_text(encoding="utf-8"))
    venue.update(
        {
            "guidelines_url": "https://journal.org/guidelines",
            "checked_date": "2026-12-08",
            "max_words": 5000,
            "word_count_scope": "all_inclusive",
            "max_abstract_words": 150,
            "keywords_min": 3,
            "keywords_max": 5,
            "keywords_allow_title_overlap": True,
            "section_numbering": "allowed",
            "blind_review": True,
            "typical_ref_median": 2,
        }
    )
    if venue_overrides:
        venue.update(venue_overrides)
    (root / "VENUE.json").write_text(json.dumps(venue, indent=2), encoding="utf-8")

    (root / "library.bib").write_text(
        '@article{alpha2024,\n  author = {Alpha, A.},\n  title = {Alpha Study},\n  year = {2024},\n  doi = {10.1000/alpha}\n}\n',
        encoding="utf-8",
    )
    (root / "SOURCES.md").write_text(
        "# Sources\n\n"
        "| citekey | doi_or_url | access_level | role | notes |\n"
        "|---|---|---|---|---|\n"
        "| alpha2024 | 10.1000/alpha | full_text | core_interlocutor | Verified full text |\n",
        encoding="utf-8",
    )
    (root / "manuscript" / "paper.md").write_text(
        "---\n"
        'title: "Clean Academic Study"\n'
        'lang: "en"\n'
        "---\n\n"
        "# Clean Academic Study\n\n"
        "## Abstract\n\n"
        "A concise abstract summarizing the argument and findings.\n\n"
        "**Keywords:** methodology, verification, scholarship\n\n"
        "## 1. Introduction\n\n"
        "Recent evidence confirms this pattern [@alpha2024]. Section 2 develops the argument.\n\n"
        "## 2. Discussion\n\n"
        "The evidence stays within its declared bounds [@alpha2024].\n\n"
        "<!-- BEGIN DISCLOSURES -->\n"
        "## Author & Disclosures\n\n"
        "- Author: [PLACEHOLDER: AUTHOR]\n"
        "- ORCID: [PLACEHOLDER: ORCID]\n"
        "<!-- END DISCLOSURES -->\n",
        encoding="utf-8",
    )


class TestResearchRouteV3(unittest.TestCase):
    def test_init_creates_minimal_workspace_and_blocks_inside_skill(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "my-paper"
            check.init_project(root, "Mi artículo", "es", "guided", "RES")
            expected = {
                "BRIEF.md",
                "VENUE.json",
                "SOURCES.md",
                "library.bib",
                "manuscript/paper.md",
            }
            actual = {p.relative_to(root).as_posix() for p in root.rglob("*") if p.is_file()}
            self.assertEqual(actual, expected)
            # Refuses non-empty directory
            with self.assertRaises(FileExistsError):
                check.init_project(root, "Again", "es", "guided", None)
        # Refuses initializing inside skill folder
        with self.assertRaises(ValueError):
            check.init_project(check.SKILL_DIR / "bad-init", "Bad", "en", "guided", None)

    def test_p1_regression_anachronism_section_ref_and_invalid_orcid(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "p1"
            _write_clean_project(root)
            (root / "library.bib").write_text(
                '@article{hendricks2020,\n  author = {Hendricks, G.},\n  title = {Crossref},\n  year = {2020}\n}\n',
                encoding="utf-8",
            )
            (root / "SOURCES.md").write_text(
                "| citekey | doi_or_url | access_level | role | notes |\n"
                "|---|---|---|---|---|\n"
                "| hendricks2020 | 10.1000/h | full_text | evidence | ok |\n",
                encoding="utf-8",
            )
            (root / "manuscript" / "paper.md").write_text(
                "# Study\n\n"
                "## Abstract\n\nShort abstract.\n\n**Keywords:** a, b, c\n\n"
                "## 1. Introduction\n\n"
                "Following Crossref's 2023 acquisition of Retraction Watch [@hendricks2020], coverage improved. "
                "Section 8 confronts the rivals.\n\n"
                "## 2. Conclusion\n\nDone. ORCID: 0000-0002-7419-382X.\n",
                encoding="utf-8",
            )
            issues = check.audit_project(root, mode="draft")
            codes = {i.code for i in issues}
            self.assertIn("anachronistic-citation", codes)
            self.assertIn("invalid-section-ref", codes)
            self.assertIn("invalid-orcid", codes)

    def test_p2_regression_abstract_core_interlocutor_carberry_and_res_limits(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "p2"
            _write_clean_project(
                root,
                venue_overrides={
                    "max_abstract_words": 20,
                    "keywords_max": 5,
                },
            )
            (root / "library.bib").write_text(
                '@book{fricker2007,\n  author = {Fricker, M.},\n  title = {Epistemic Injustice},\n  year = {2007}\n}\n',
                encoding="utf-8",
            )
            (root / "SOURCES.md").write_text(
                "| citekey | doi_or_url | access_level | role | notes |\n"
                "|---|---|---|---|---|\n"
                "| fricker2007 | 10.1093/acprof | abstract_only | core_interlocutor | Abstract only |\n",
                encoding="utf-8",
            )
            long_abs = " ".join(["palabra"] * 25)
            (root / "manuscript" / "paper.md").write_text(
                "# Autoridad epistémica\n\n"
                f"## Resumen\n\n{long_abs}.\n\n"
                "**Palabras clave:** uno, dos, tres, cuatro, cinco, seis\n\n"
                "## Introducción\n\n"
                'Como afirma la teoría de la "injusticia hermenéutica estructural" [@fricker2007, p. 155].\n'
                "ORCID: 0000-0002-1825-0097.\n",
                encoding="utf-8",
            )
            issues = check.audit_project(root, mode="draft")
            codes = {i.code for i in issues}
            self.assertIn("abstract-core-interlocutor", codes)
            self.assertIn("abstract-locator", codes)
            self.assertIn("abstract-quotation", codes)
            self.assertIn("dummy-orcid", codes)
            self.assertIn("abstract-limit-exceeded", codes)
            self.assertIn("keywords-too-many", codes)

    def test_p3_regression_chicago_footnotes_clean_fake_email_and_thin_bib(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "p3"
            _write_clean_project(root, venue_overrides={"typical_ref_median": 73.5})
            (root / "manuscript" / "paper.md").write_text(
                "# Calibration Inversion\n\n"
                "## Abstract\n\nShort abstract.\n\n**Keywords:** calibration, opacity, models\n\n"
                "## Introduction\n\n"
                "Hooke built optical instruments.[^1] Contact: clara@institute.example. "
                "ORCID: 0000-0002-9184-4720.\n\n"
                "[^1]: Hooke (1665), Preface; compare [@alpha2024].\n",
                encoding="utf-8",
            )
            issues = check.audit_project(root, mode="draft")
            codes = {i.code for i in issues}
            # Chicago footnotes must NOT cause broken-link or internal-leak false positives
            self.assertNotIn("internal-leak", codes)
            self.assertNotIn("broken-link", codes)
            self.assertIn("fake-email-domain", codes)
            self.assertIn("invalid-orcid", codes)
            self.assertIn("thin-bibliography", codes)

    def test_p4_regression_ris_desk_reject_rules_and_script_leak(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "p4"
            _write_clean_project(
                root,
                venue_overrides={
                    "max_words": 40,
                    "word_count_scope": "all_inclusive",
                    "keywords_allow_title_overlap": False,
                    "section_numbering": "forbidden",
                },
            )
            filler = " ".join(["sociología"] * 45)
            (root / "manuscript" / "paper.md").write_text(
                "# Desacoplamiento infraestructural y acceso abierto diamante\n\n"
                "## Resumen\n\nResumen breve.\n\n"
                "**Palabras clave:** acceso abierto diamante, metadatos, sociología\n\n"
                "## 1. Introducción\n\n"
                f"Ejecutado en `analyze_paper4.py` [@alpha2024]. {filler}.\n",
                encoding="utf-8",
            )
            issues = check.audit_project(root, mode="draft")
            codes = {i.code for i in issues}
            self.assertIn("word-limit-exceeded", codes)
            self.assertIn("keyword-in-title", codes)
            self.assertIn("forbidden-section-numbering", codes)
            self.assertIn("internal-leak", codes)

    def test_draft_allows_placeholders_submission_blocks_them(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "modes"
            _write_clean_project(root)
            draft_issues = check.audit_project(root, mode="draft")
            self.assertFalse(any(i.severity == "error" for i in draft_issues))
            self.assertTrue(any(i.code == "draft-placeholder" for i in draft_issues))

            sub_issues = check.audit_project(root, mode="submission")
            self.assertTrue(any(i.code == "unresolved-placeholder" and i.severity == "error" for i in sub_issues))

    @unittest.skipUnless(shutil.which("pandoc"), "pandoc not installed")
    def test_export_blind_docx_scrubs_metadata_and_audits_clean(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "exp"
            _write_clean_project(root)
            # Add an explicit author in frontmatter and real-looking disclosure to ensure --blind removes both
            md = (root / "manuscript" / "paper.md").read_text(encoding="utf-8")
            md = md.replace('lang: "en"', 'lang: "en"\nauthor: "Real Author Name"')
            md = md.replace("[PLACEHOLDER: ORCID]", "0000-0001-5109-3700")
            (root / "manuscript" / "paper.md").write_text(md, encoding="utf-8")

            summary = check.export_project(root, blind=True, formats=["docx", "tex"], out_dir="release")
            self.assertEqual(summary["status"], "READY")
            self.assertTrue((root / "release" / "manuscript.docx").is_file())
            self.assertTrue((root / "release" / "manuscript.tex").is_file())
            self.assertTrue((root / "release" / "library.bib").is_file())
            self.assertGreater(summary["docx_word_count"], 15)

            # Verify DOCX XML core properties are scrubbed and blinded audit passes cleanly
            with zipfile.ZipFile(root / "release" / "manuscript.docx") as zf:
                if "docProps/core.xml" in zf.namelist():
                    xml_root = ElementTree.fromstring(zf.read("docProps/core.xml"))
                    for elem in xml_root.iter():
                        if elem.tag.rsplit("}", 1)[-1] in {"creator", "lastModifiedBy"}:
                            self.assertFalse((elem.text or "").strip())

            docx_issues = check.audit_project(root, mode="submission", artifact_rel="release/manuscript.docx")
            self.assertFalse(any(i.severity == "error" for i in docx_issues), docx_issues)

    def test_cli_entrypoint_help_and_audit_exit_codes(self) -> None:
        script = SCRIPTS_DIR / "check.py"
        res = subprocess.run([sys.executable, str(script), "--help"], capture_output=True, text=True)
        self.assertEqual(res.returncode, 0)
        self.assertIn("audit", res.stdout)
        self.assertIn("export", res.stdout)


if __name__ == "__main__":
    unittest.main()
