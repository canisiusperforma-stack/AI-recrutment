"""Stockage privé de fichiers : MinIO/S3 en production, disque local en développement."""

import asyncio
from io import BytesIO
from pathlib import Path
from urllib.parse import urlparse

from ...core.config import settings


class ObjectStore:
    def __init__(self) -> None:
        self.driver = settings.STORAGE_DRIVER.lower()
        self._client = None
        self.bucket = settings.S3_BUCKET

        if self.driver == "s3":
            from minio import Minio

            endpoint = urlparse(settings.S3_ENDPOINT_URL).netloc or "localhost:9000"
            self._client = Minio(
                endpoint,
                access_key=settings.S3_ACCESS_KEY,
                secret_key=settings.S3_SECRET_KEY,
                secure=settings.S3_ENDPOINT_URL.startswith("https://"),
            )
        else:
            self.root = Path(settings.UPLOAD_DIR).resolve()
            self.root.mkdir(parents=True, exist_ok=True)

    async def ensure_bucket(self) -> None:
        if self.driver != "s3":
            return
        found = await asyncio.to_thread(self._client.bucket_exists, self.bucket)
        if not found:
            await asyncio.to_thread(self._client.make_bucket, self.bucket)

    async def put(self, key: str, data: bytes, content_type: str) -> None:
        if self.driver == "s3":
            await self.ensure_bucket()
            await asyncio.to_thread(
                self._client.put_object,
                self.bucket,
                key,
                BytesIO(data),
                len(data),
                content_type,
            )
            return
        target = self.root / key
        target.parent.mkdir(parents=True, exist_ok=True)
        await asyncio.to_thread(target.write_bytes, data)

    async def get(self, key: str) -> bytes:
        if self.driver == "s3":
            response = await asyncio.to_thread(self._client.get_object, self.bucket, key)
            try:
                return response.read()
            finally:
                response.close()
                response.release_conn()
        return await asyncio.to_thread((self.root / key).read_bytes)

    async def delete(self, key: str) -> None:
        if self.driver == "s3":
            await asyncio.to_thread(self._client.remove_object, self.bucket, key)
            return
        target = self.root / key
        if target.exists():
            await asyncio.to_thread(target.unlink)

    def presigned_url(self, key: str, expires_seconds: int = 900) -> str:
        """URL d'accès temporaire. Le driver local passe par un endpoint authentifié."""
        if self.driver == "s3":
            from datetime import timedelta

            return self._client.presigned_get_object(
                self.bucket, key, expires=timedelta(seconds=expires_seconds)
            )
        return f"{settings.API_V1_PREFIX}/documents/file/{key}"


store = ObjectStore()
