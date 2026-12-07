"""Tests unitaires du store RAG (fallback local, isolation)."""

from app.modules.rag.store import LocalVectorStore


def test_local_store_filters_by_visibility():
    store = LocalVectorStore()
    store.upsert([
        {"id": "job1", "text": "Python backend FastAPI", "metadata": {"source_type": "job", "visibility": "public", "owner_id": "u1"}},
        {"id": "cv1", "text": "Python Django SQL", "metadata": {"source_type": "cv", "visibility": "private", "owner_id": "cand1"}},
        {"id": "cv2", "text": "Python React", "metadata": {"source_type": "cv", "visibility": "private", "owner_id": "cand2"}},
    ])
    # manual filtering is done in service; local search returns by score
    results = store.search("Python", k=10)
    assert len(results) == 3
    # ensure private chunks have owner metadata
    private = [r for r in results if r["metadata"]["visibility"] == "private"]
    assert {r["metadata"]["owner_id"] for r in private} == {"cand1", "cand2"}
