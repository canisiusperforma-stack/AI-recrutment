"""Stockage vectoriel RAG.

Utilise ChromaDB quand disponible, sinon fallback local en mémoire (cosinus
sur vecteurs bag-of-words hashés) pour garder le système fonctionnel en dev.
Les métadonnées de permission sont filtrées avant retour.
"""

from __future__ import annotations

import math
import re
from collections import Counter
from dataclasses import dataclass, field
from typing import Any


def _tokens(text: str) -> list[str]:
    return re.findall(r"[a-zà-ÿ0-9+#.]{2,}", text.lower())


def _embed(text: str, dim: int = 256) -> list[float]:
    vec = [0.0] * dim
    counts = Counter(_tokens(text))
    for token, count in counts.items():
        vec[hash(token) % dim] += float(count)
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [v / norm for v in vec]


def _cosine(a: list[float], b: list[float]) -> float:
    return sum(x * y for x, y in zip(a, b, strict=False))


@dataclass
class RagChunk:
    id: str
    text: str
    metadata: dict[str, Any]
    vector: list[float] = field(default_factory=list)


class LocalVectorStore:
    def __init__(self) -> None:
        self._chunks: dict[str, RagChunk] = {}

    def upsert(self, chunks: list[dict[str, Any]]) -> None:
        for chunk in chunks:
            self._chunks[chunk["id"]] = RagChunk(
                id=chunk["id"],
                text=chunk["text"],
                metadata=chunk.get("metadata", {}),
                vector=_embed(chunk["text"]),
            )

    def delete_by_source(self, source_id: str) -> None:
        self._chunks = {k: v for k, v in self._chunks.items() if v.metadata.get("source_id") != source_id}

    def search(self, query: str, k: int = 5, where: dict[str, Any] | None = None) -> list[dict[str, Any]]:
        q = _embed(query)
        results = []
        for chunk in self._chunks.values():
            if where and not all(chunk.metadata.get(key) == value for key, value in where.items()):
                continue
            # list-based filters
            allowed = where or {}
            if "__allowed_user_id" in allowed:
                uid = allowed["__allowed_user_id"]
                scope = chunk.metadata.get("visibility", "private")
                owner = chunk.metadata.get("owner_id")
                if scope == "private" and owner != uid:
                    continue
            score = _cosine(q, chunk.vector)
            results.append({"id": chunk.id, "text": chunk.text, "metadata": chunk.metadata, "score": score})
        results.sort(key=lambda item: item["score"], reverse=True)
        return results[:k]


class RAGStore:
    """Façade. Tente ChromaDB, fallback local."""

    def __init__(self) -> None:
        self._local = LocalVectorStore()
        self._chroma = None
        try:
            import chromadb  # type: ignore

            client = chromadb.Client()
            self._chroma = client.get_or_create_collection(name="ai_recruitment")
        except Exception:  # noqa: BLE001
            self._chroma = None

    @property
    def backend_name(self) -> str:
        return "chroma" if self._chroma is not None else "local"

    def upsert(self, chunks: list[dict[str, Any]]) -> None:
        if not chunks:
            return
        if self._chroma is None:
            self._local.upsert(chunks)
            return
        self._chroma.upsert(
            ids=[c["id"] for c in chunks],
            documents=[c["text"] for c in chunks],
            metadatas=[c.get("metadata", {}) for c in chunks],
        )

    def delete_by_source(self, source_id: str) -> None:
        if self._chroma is None:
            self._local.delete_by_source(source_id)
            return
        try:
            self._chroma.delete(where={"source_id": source_id})
        except Exception:  # noqa: BLE001, S110
            pass

    def search(self, query: str, k: int = 5, where: dict[str, Any] | None = None) -> list[dict[str, Any]]:
        where = where or {}
        # permission filter handled in local mode; for chroma we pass simple where
        simple_where = {k: v for k, v in where.items() if not k.startswith("__")}
        if self._chroma is None:
            return self._local.search(query, k=k, where=where)

        results = self._chroma.query(query_texts=[query], n_results=k, where=simple_where or None)
        out = []
        ids = (results.get("ids") or [[]])[0]
        docs = (results.get("documents") or [[]])[0]
        metas = (results.get("metadatas") or [[]])[0]
        distances = (results.get("distances") or [[]])[0] if results.get("distances") else [0.0] * len(ids)
        for i, doc_id in enumerate(ids):
            out.append({
                "id": doc_id,
                "text": docs[i] if i < len(docs) else "",
                "metadata": metas[i] if i < len(metas) else {},
                "score": 1 - float(distances[i]) if i < len(distances) else 0.0,
            })
        # apply owner visibility guard
        allowed_uid = where.get("__allowed_user_id")
        if allowed_uid:
            out = [r for r in out if r["metadata"].get("visibility") != "private" or r["metadata"].get("owner_id") == allowed_uid]
        return out


rag_store = RAGStore()
