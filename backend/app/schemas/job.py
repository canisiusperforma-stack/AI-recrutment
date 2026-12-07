"""Schémas des offres d'emploi, catégories et départements."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from ..core.constants import EmploymentType, JobStatus
from ..models.job import SalaryRange


class SalaryCreate(SalaryRange):
    @model_validator(mode="after")
    def check_range(self) -> "SalaryCreate":
        if self.min is not None and self.max is not None and self.min > self.max:
            raise ValueError("Le salaire minimum ne peut pas dépasser le maximum")
        return self


class JobCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    company_name: str = Field(default="AI Recruitment", max_length=150)
    description: str = Field(min_length=20)
    responsibilities: list[str] = Field(default_factory=list)
    required_skills: list[str] = Field(default_factory=list)
    education_level: str | None = Field(default=None, max_length=120)
    experience_years: int = Field(default=0, ge=0, le=50)
    location: str = Field(min_length=2, max_length=150)
    remote: bool = False
    employment_type: EmploymentType = EmploymentType.CDI
    salary: SalaryCreate = Field(default_factory=SalaryCreate)
    category_id: str | None = None
    department_id: str | None = None
    closes_at: datetime | None = None

    @field_validator("title", "location")
    @classmethod
    def strip(cls, value: str) -> str:
        return value.strip()


class JobUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    company_name: str | None = Field(default=None, max_length=150)
    description: str | None = Field(default=None, min_length=20)
    responsibilities: list[str] | None = None
    required_skills: list[str] | None = None
    education_level: str | None = None
    experience_years: int | None = Field(default=None, ge=0, le=50)
    location: str | None = None
    remote: bool | None = None
    employment_type: EmploymentType | None = None
    salary: SalaryCreate | None = None
    category_id: str | None = None
    department_id: str | None = None
    closes_at: datetime | None = None


class JobOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    title: str
    company_name: str
    company_id: str | None
    department_id: str | None
    category_id: str | None
    recruiter_id: str
    description: str
    responsibilities: list[str]
    required_skills: list[str]
    education_level: str | None
    experience_years: int
    location: str
    remote: bool
    employment_type: EmploymentType
    salary: SalaryRange
    status: JobStatus
    published_at: datetime | None
    closes_at: datetime | None
    applications_count: int
    views_count: int
    created_at: datetime
    updated_at: datetime
    saved: bool = False


class JobList(BaseModel):
    items: list[JobOut]
    total: int
    page: int
    page_size: int
    pages: int


class CategoryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str | None = None


class CategoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = None
    active: bool | None = None


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    slug: str
    description: str | None
    active: bool


class DepartmentCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    company_id: str | None = None
    parent_id: str | None = None
    head_id: str | None = None
    description: str | None = None


class DepartmentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    company_id: str | None = None
    parent_id: str | None = None
    head_id: str | None = None
    description: str | None = None


class DepartmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    slug: str
    company_id: str | None
    parent_id: str | None
    head_id: str | None
    description: str | None
