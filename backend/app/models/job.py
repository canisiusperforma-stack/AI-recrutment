"""Collection MongoDB `jobs` — offres d'emploi et workflow de publication."""

from datetime import datetime
from typing import ClassVar

from beanie import Document, Indexed, PydanticObjectId
from pydantic import BaseModel, Field
from pymongo import IndexModel

from ..core.constants import EmploymentType, JobStatus
from . import utcnow


class SalaryRange(BaseModel):
    min: int | None = None
    max: int | None = None
    currency: str = "EUR"


class Job(Document):
    title: str
    slug: Indexed(str, unique=True)  # type: ignore[valid-type]
    company_name: str = "AI Recruitment"
    company_id: PydanticObjectId | None = None
    department_id: PydanticObjectId | None = None
    category_id: PydanticObjectId | None = None
    recruiter_id: PydanticObjectId

    description: str
    responsibilities: list[str] = Field(default_factory=list)
    required_skills: list[str] = Field(default_factory=list)
    education_level: str | None = None
    experience_years: int = 0
    location: str
    remote: bool = False
    employment_type: EmploymentType = EmploymentType.CDI
    salary: SalaryRange = Field(default_factory=SalaryRange)

    status: JobStatus = JobStatus.DRAFT
    published_at: datetime | None = None
    closes_at: datetime | None = None

    applications_count: int = 0
    views_count: int = 0
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)

    class Settings:
        name = "jobs"
        indexes: ClassVar[list[IndexModel]] = [
            IndexModel([("status", 1), ("published_at", -1)]),
            IndexModel([("recruiter_id", 1), ("status", 1)]),
            IndexModel([("company_id", 1), ("department_id", 1)]),
            IndexModel([("title", "text"), ("description", "text"), ("required_skills", "text")]),
        ]
