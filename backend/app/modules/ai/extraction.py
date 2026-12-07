"""Extraction de texte et d'informations CV (PDF/DOCX/DOC/PNG/JPG)."""

from __future__ import annotations

import re
import subprocess
from pathlib import Path
from typing import Any

EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
PHONE_RE = re.compile(r"(?:\+?\d[\d\s().-]{7,}\d)")
YEAR_RE = re.compile(r"\b(19|20)\d{2}\b")

SKILL_CATALOG = {
    "python", "java", "javascript", "typescript", "react", "next.js", "node", "node.js",
    "fastapi", "django", "flask", "sql", "mongodb", "postgresql", "mysql", "redis",
    "docker", "kubernetes", "git", "linux", "aws", "azure", "gcp", "tensorflow",
    "pytorch", "scikit-learn", "pandas", "numpy", "nlp", "machine learning", "data",
    "power bi", "excel", "figma", "agile", "scrum", "jira", "c++", "c#", "php",
    "laravel", "spring", "angular", "vue", "html", "css", "tailwind", "api rest",
}
LANGUAGE_CATALOG = {
    "français", "francais", "anglais", "arabe", "espagnol", "allemand", "italien",
    "english", "french", "arabic", "spanish", "german",
}
DEGREE_KEYWORDS = [
    "licence", "bachelor", "master", "mastère", "ingénieur", "ingenieur", "doctorat",
    "phd", "bts", "dut", "mba", "bac", "certificat", "diplôme", "diplome",
]
CERT_KEYWORDS = [
    "aws", "azure", "gcp", "pmp", "scrum", "itil", "cisco", "ccna", "comptia",
    "oracle", "salesforce", "toeic", "toefl", "ielts", "delf", "dalf", "certif",
]
EXPERIENCE_KEYWORDS = [
    "expérience", "experience", "stage", "poste", "développeur", "developpeur",
    "ingénieur", "ingenieur", "manager", "chef", "consultant", "analyste", "projet",
    "société", "societe", "company", "entreprise",
]


def extract_text(filename: str, mime_type: str, data: bytes) -> str:
    suffix = Path(filename).suffix.lower()
    if mime_type == "application/pdf" or suffix == ".pdf":
        return _extract_pdf(data)
    if suffix == ".docx" or "wordprocessingml" in mime_type:
        return _extract_docx(data)
    if suffix == ".doc" or mime_type == "application/msword":
        return _extract_doc(data)
    if mime_type.startswith("image/") or suffix in {".png", ".jpg", ".jpeg"}:
        return _extract_image(data)
    raise ValueError("Format non supporté pour l'extraction")


def _extract_pdf(data: bytes) -> str:
    try:
        import fitz  # PyMuPDF
    except Exception as exc:
        raise ValueError("PyMuPDF non disponible pour l'extraction PDF") from exc
    doc = fitz.open(stream=data, filetype="pdf")
    try:
        return "\n".join(page.get_text("text") for page in doc).strip()
    finally:
        doc.close()


def _extract_docx(data: bytes) -> str:
    try:
        from docx import Document
    except Exception as exc:
        raise ValueError("python-docx non disponible") from exc
    from io import BytesIO

    document = Document(BytesIO(data))
    parts = [paragraph.text for paragraph in document.paragraphs if paragraph.text.strip()]
    for table in document.tables:
        for row in table.rows:
            parts.extend(cell.text.strip() for cell in row.cells if cell.text.strip())
    return "\n".join(parts).strip()


def _extract_doc(data: bytes) -> str:
    # Ancien format DOC : tentative via antiword (si installé), sinon message explicite.
    try:
        result = subprocess.run(
            ["antiword", "-"],
            input=data,
            capture_output=True,
            timeout=20,
            check=False,
        )
        if result.returncode == 0 and result.stdout.strip():
            return result.stdout.decode("utf-8", errors="ignore").strip()
    except Exception:  # noqa: BLE001, S110
        pass
    raise ValueError("Extraction DOC indisponible (antiword non installé). Convertissez en DOCX/PDF.")


def _extract_image(data: bytes) -> str:
    try:
        import pytesseract
        from PIL import Image
    except Exception as exc:
        raise ValueError("Tesseract/Pillow non disponible pour l'OCR image") from exc
    from io import BytesIO

    image = Image.open(BytesIO(data))
    try:
        return pytesseract.image_to_string(image, lang="fra+eng").strip()
    except Exception:  # noqa: BLE001
        return pytesseract.image_to_string(image).strip()


def parse_profile(text: str) -> dict[str, Any]:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    lower = text.lower()

    email = EMAIL_RE.search(text)
    phone = PHONE_RE.search(text)
    skills = sorted({skill for skill in SKILL_CATALOG if skill in lower})
    languages = sorted({lang for lang in LANGUAGE_CATALOG if lang in lower})
    degrees = _collect_lines(lines, DEGREE_KEYWORDS)
    education = degrees[:]
    certifications = _collect_lines(lines, CERT_KEYWORDS)
    experiences = _collect_experiences(lines)

    first_name, last_name = _guess_name(lines)
    return {
        "first_name": first_name,
        "last_name": last_name,
        "email": email.group(0) if email else None,
        "phone": phone.group(0).strip() if phone else None,
        "skills": skills,
        "education": education,
        "degrees": degrees,
        "experiences": experiences,
        "languages": languages,
        "certifications": certifications,
    }


def _collect_lines(lines: list[str], keywords: list[str], limit: int = 12) -> list[str]:
    found: list[str] = []
    for line in lines:
        low = line.lower()
        if any(keyword in low for keyword in keywords):
            cleaned = re.sub(r"\s+", " ", line).strip(" -•\t")
            if 3 < len(cleaned) < 180 and cleaned not in found:
                found.append(cleaned)
        if len(found) >= limit:
            break
    return found


def _collect_experiences(lines: list[str]) -> list[str]:
    found: list[str] = []
    for line in lines:
        low = line.lower()
        if (YEAR_RE.search(line) and any(k in low for k in EXPERIENCE_KEYWORDS)) or any(
            k in low for k in ["stage", "développeur", "developpeur", "consultant", "ingénieur", "ingenieur", "manager", "analyste"]
        ):
            cleaned = re.sub(r"\s+", " ", line).strip(" -•\t")
            if 10 < len(cleaned) < 200 and cleaned not in found:
                found.append(cleaned)
        if len(found) >= 10:
            break
    return found


def _guess_name(lines: list[str]) -> tuple[str | None, str | None]:
    for line in lines[:8]:
        low = line.lower()
        if any(token in low for token in ["curriculum", "cv", "resume", "@", "http", "tel", "email"]):
            continue
        # "Nom: ..." / "Prénom: ..."
        m = re.search(r"(?:nom|name)\s*[:\-]\s*([A-Za-zÀ-ÿ' -]{2,})", line, re.IGNORECASE)
        if m:
            parts = m.group(1).strip().split()
            if len(parts) >= 2:
                return parts[0], " ".join(parts[1:])
            return None, parts[0]
        # simple "First Last" line
        if re.fullmatch(r"[A-Za-zÀ-ÿ' -]{4,50}", line) and len(line.split()) in {2, 3}:
            parts = line.split()
            return parts[0], " ".join(parts[1:])
    return None, None
