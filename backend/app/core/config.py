"""Configuration centralisée via variables d'environnement (Pydantic Settings)."""

from functools import lru_cache
from typing import Annotated

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    PROJECT_NAME: str = "AI Recruitment Platform"
    API_V1_PREFIX: str = "/api/v1"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    MONGODB_URI: str = "mongodb://localhost:27017"
    MONGODB_DB: str = "ai_recruitment"

    REDIS_URL: str = "redis://localhost:6379/0"

    # `NoDecode` : pydantic-settings ne tente pas un JSON decode automatique,
    # on accepte donc une liste JSON OU une chaîne séparée par des virgules.
    BACKEND_CORS_ORIGINS: Annotated[list[str], NoDecode] = ["http://localhost:3000"]

    JWT_SECRET_KEY: str = "dev-only-secret-key-replace-before-production-32b"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    S3_ENDPOINT_URL: str | None = None
    S3_BUCKET: str = "recruitment"
    S3_ACCESS_KEY: str = "minioadmin"
    S3_SECRET_KEY: str = "minioadmin"
    STORAGE_DRIVER: str = "local"  # "local" en dev, "s3" avec MinIO en Docker
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_MB: int = 25

    # Emails transactionnels (absent = mode développement, lien dans les logs)
    FRONTEND_URL: str = "http://localhost:3000"
    SMTP_HOST: str | None = None
    SMTP_PORT: int = 587
    SMTP_USER: str | None = None
    SMTP_PASSWORD: str | None = None
    SMTP_FROM: str = "no-reply@ai-recruitment.local"

    LOG_LEVEL: str = "INFO"

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def split_origins(cls, value: object) -> object:
        if isinstance(value, str):
            text = value.strip()
            if text.startswith("["):
                import json

                return json.loads(text)
            return [item.strip() for item in text.split(",") if item.strip()]
        return value

    @model_validator(mode="after")
    def validate_production_secrets(self) -> "Settings":
        if self.ENVIRONMENT.lower() == "production" and len(self.JWT_SECRET_KEY) < 32:
            raise ValueError("JWT_SECRET_KEY doit contenir au moins 32 caractères en production")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
