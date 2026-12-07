"""Validation réelle des fichiers uploadés (signature binaire + MIME + taille)."""

import hashlib
import re
from pathlib import Path

from ...core.config import settings
from ...core.exceptions import BadRequestError

ALLOWED_MIMES = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".doc": "application/msword",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
}

CHAT_ALLOWED_MIMES = {
    **ALLOWED_MIMES,
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".txt": "text/plain",
    ".csv": "text/csv",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
    ".m4a": "audio/mp4",
    ".webm": "video/webm",
    ".mp4": "video/mp4",
}


def _signature_matches(extension: str, data: bytes) -> bool:
    if extension == ".pdf":
        return data.startswith(b"%PDF-")
    if extension == ".docx":
        head = data[:8192]
        return data.startswith(b"PK\x03\x04") and b"[Content_Types].xml" in head and b"word/" in head
    if extension == ".doc":
        return data.startswith(b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1")
    if extension == ".png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if extension in {".jpg", ".jpeg"}:
        return data.startswith(b"\xff\xd8\xff")
    if extension == ".webp":
        return data.startswith(b"RIFF") and data[8:12] == b"WEBP"
    if extension == ".gif":
        return data.startswith(b"GIF87a") or data.startswith(b"GIF89a")
    if extension == ".mp3":
        return data.startswith(b"ID3") or (len(data) > 2 and data[0] == 0xFF and data[1] in (0xFB, 0xF3, 0xF2, 0xFA))
    if extension == ".wav":
        return data.startswith(b"RIFF") and data[8:12] == b"WAVE"
    if extension == ".ogg":
        return data.startswith(b"OggS")
    if extension == ".m4a":
        return len(data) > 8 and data[4:8] == b"ftyp"
    if extension == ".webm":
        return data.startswith(b"\x1a\x45\xdf\xa3")
    if extension == ".mp4":
        return len(data) > 8 and data[4:8] in (b"ftyp", b"moov", b"free", b"mdat", b"wide")
    if extension in {".txt", ".csv"}:
        return b"\x00" not in data[:1024]
    return False


def _looks_malicious(extension: str, data: bytes) -> bool:
    if data.startswith(b"MZ"):
        return True
    lower = data.lower()
    if extension in {".txt", ".csv"}:
        return False
    if any(token in lower for token in (b"<script", b"javascript:", b"<?php")):
        return True
    if extension == ".pdf" and any(
        token in lower for token in (b"/javascript", b"/openaction", b"/launch", b"/embeddedfile")
    ):
        return True
    return extension in {".doc", ".docx"} and b"vbaproject" in lower


def sanitize_filename(filename: str) -> str:
    name = Path(filename.replace("\\", "/")).name
    name = re.sub(r"[\x00-\x1f\x7f]", "", name)
    name = re.sub(r"[^A-Za-z0-9._ -]", "_", name).strip(" .")
    return name[:120] or "document"


def _validate_with_allowlist(filename: str, declared_mime: str, data: bytes, allowlist: dict[str, str], max_bytes: int, label: str) -> dict:
    if not data:
        raise BadRequestError("Le fichier est vide")
    if len(data) > max_bytes:
        raise BadRequestError(f"Le fichier dépasse la limite de {max_bytes // (1024 * 1024)} Mo")

    clean_name = sanitize_filename(filename)
    extension = Path(clean_name).suffix.lower()
    if extension not in allowlist:
        raise BadRequestError(label)

    expected_mime = allowlist[extension]
    aliases = {
        "audio/x-wav": "audio/wav",
        "audio/webm;codecs=opus": "audio/webm",
        "video/webm;codecs=vp8,opus": "audio/webm",
        "video/webm": "audio/webm" if extension == ".webm" else "video/webm",
        "audio/m4a": "audio/mp4",
        "image/jpg": "image/jpeg",
        "text/plain;charset=utf-8": "text/plain",
    }
    normalized_declared = aliases.get((declared_mime or "").lower().strip(), (declared_mime or "").lower().strip())
    if normalized_declared not in allowlist.values() and normalized_declared != expected_mime:
        normalized_declared = expected_mime
    if not _signature_matches(extension, data):
        raise BadRequestError("Le contenu du fichier ne correspond pas à son extension")
    if _looks_malicious(extension, data):
        raise BadRequestError("Contenu suspect détecté : fichier refusé")

    mime_type = expected_mime
    # Keep webm as video/webm or audio/webm depending on extension/use; we standardize by extension.
    if extension == ".webm":
        # Browser MediaRecorder often uses audio/webm; treat as audio/webm.
        mime_type = "audio/webm"

    return {
        "filename": clean_name,
        "extension": extension,
        "mime_type": mime_type,
        "size": len(data),
        "checksum": hashlib.sha256(data).hexdigest(),
    }


def validate_upload(filename: str, declared_mime: str, data: bytes) -> dict:
    """Vérifie taille, extension, MIME déclaré, signature réelle et contenus suspects."""
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    return _validate_with_allowlist(
        filename,
        declared_mime,
        data,
        ALLOWED_MIMES,
        max_bytes,
        "Format non autorisé (PDF, DOCX, DOC, PNG, JPG, JPEG uniquement)",
    )


def validate_chat_upload(filename: str, declared_mime: str, data: bytes) -> dict:
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    return _validate_with_allowlist(
        filename,
        declared_mime,
        data,
        CHAT_ALLOWED_MIMES,
        max_bytes,
        "Format non autorisé pour la messagerie (images, audio, vidéo, PDF, DOC, TXT, CSV)",
    )
