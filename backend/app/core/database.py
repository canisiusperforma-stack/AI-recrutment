"""Connexion MongoDB asynchrone (PyMongo Async) et initialisation Beanie."""

from beanie import init_beanie
from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase

from ..models.application import Application
from ..models.call import Call
from ..models.candidate import Candidate
from ..models.category import Category
from ..models.conversation import Conversation
from ..models.cv_analysis import CVAnalysis
from ..models.department import Department
from ..models.document import Document
from ..models.interview import Interview
from ..models.job import Job
from ..models.message import Message
from ..models.notification import Notification
from ..models.saved_job import SavedJob
from ..models.session import Session
from ..models.user import User
from .config import settings

DOCUMENT_MODELS = [
    User,
    Session,
    Candidate,
    Job,
    Category,
    Department,
    SavedJob,
    Document,
    Application,
    Interview,
    Notification,
    Conversation,
    Message,
    Call,
    CVAnalysis,
]

_client: AsyncMongoClient | None = None
_database: AsyncDatabase | None = None


async def connect_to_mongo() -> None:
    global _client, _database
    _client = AsyncMongoClient(settings.MONGODB_URI)
    _database = _client[settings.MONGODB_DB]
    await init_beanie(database=_database, document_models=DOCUMENT_MODELS)


async def drop_test_database() -> None:
    """Utilisé uniquement par les tests d'intégration."""
    client = AsyncMongoClient(settings.MONGODB_URI)
    await client.drop_database(settings.MONGODB_DB)
    await client.close()


async def close_mongo() -> None:
    global _client, _database
    if _client is not None:
        await _client.close()
    _client = None
    _database = None


def get_database() -> AsyncDatabase:
    if _database is None:
        raise RuntimeError("MongoDB n'est pas connecté")
    return _database


async def ping_mongo() -> bool:
    try:
        await get_database().command("ping")
        return True
    except Exception:  # noqa: BLE001 - un health check doit toujours dégrader proprement
        return False
