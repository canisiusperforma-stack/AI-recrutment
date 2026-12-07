"""Helpers d'URL signées pour les documents privés."""

from .s3_client import store


def document_url(file_key: str, expires_seconds: int = 900) -> str:
    return store.presigned_url(file_key, expires_seconds)
