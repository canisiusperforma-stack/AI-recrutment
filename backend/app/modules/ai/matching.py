"""Matching explicable CV <-> offre (sans attributs sensibles, sans rejet automatique)."""

from __future__ import annotations

from typing import Any


def _normalize(values: list[str]) -> list[str]:
    out: list[str] = []
    for value in values:
        v = " ".join(str(value).lower().split())
        if v and v not in out:
            out.append(v)
    return out


def _contains(haystack: list[str], needle: str) -> bool:
    n = needle.lower()
    return any(n == item or n in item or item in n for item in haystack)


def compute_match(profile: dict[str, Any], job: dict[str, Any]) -> dict[str, Any]:
    skills = _normalize(profile.get("skills") or [])
    certifications = _normalize(profile.get("certifications") or [])

    required_skills = _normalize(job.get("required_skills") or [])
    nice_skills = _normalize(job.get("nice_to_have_skills") or [])
    description = str(job.get("description") or "").lower()
    requirements = str(job.get("requirements") or "").lower()
    job_text = f"{description}\n{requirements}"

    matched_skills = [s for s in required_skills if _contains(skills, s)]
    missing_skills = [s for s in required_skills if s not in matched_skills]
    nice_matched = [s for s in nice_skills if _contains(skills, s)]

    # Experience relevance: look for overlap with job keywords/required skills in experience lines
    exp_hits = []
    for line in profile.get("experiences") or []:
        low = str(line).lower()
        if any(skill in low for skill in required_skills) or any(token in low for token in job_text.split()[:40] if len(token) > 5):
            exp_hits.append(str(line))
    exp_hits = exp_hits[:5]

    edu_hits = [line for line in (profile.get("education") or profile.get("degrees") or []) if line]
    cert_hits = [c for c in certifications if c in job_text or any(c in s for s in required_skills + nice_skills)] or certifications[:2]

    # Weighted score (transparent). Missing sections reduce confidence but do not reject.
    components: list[tuple[str, float, float]] = []
    if required_skills:
        components.append(("skills", len(matched_skills) / len(required_skills), 0.5))
    elif skills:
        components.append(("skills", 0.5, 0.5))  # no explicit requirements
    else:
        components.append(("skills", 0.0, 0.5))

    components.append(("experience", min(1.0, len(exp_hits) / 2) if (profile.get("experiences") or []) else 0.2, 0.2))
    components.append(("education", 0.8 if edu_hits else 0.2, 0.15))
    components.append(("certifications", min(1.0, len(cert_hits) / 2) if cert_hits else 0.3, 0.15))

    total_weight = sum(weight for _, _, weight in components)
    score = round(sum(value * weight for _, value, weight in components) / total_weight * 100, 1)

    strengths: list[str] = []
    gaps: list[str] = []
    if matched_skills:
        strengths.append(f"Compétences correspondantes : {', '.join(matched_skills[:8])}")
    if nice_matched:
        strengths.append(f"Compétences bonus : {', '.join(nice_matched[:5])}")
    if exp_hits:
        strengths.append("Expériences pertinentes détectées dans le CV")
    if edu_hits:
        strengths.append("Formation/diplôme renseigné")

    if missing_skills:
        gaps.append(f"Compétences manquantes ou non détectées : {', '.join(missing_skills[:8])}")
    if not exp_hits:
        gaps.append("Expérience directement liée à l'offre peu visible")
    if not cert_hits:
        gaps.append("Aucune certification clé détectée")

    if score >= 75:
        recommendation = "Profil très pertinent — à examiner en priorité."
    elif score >= 50:
        recommendation = "Profil partiellement aligné — vérifier les compétences manquantes."
    else:
        recommendation = "Alignement partiel — revue humaine recommandée (aucun rejet automatique)."

    summary = (
        f"Score {score}/100 basé sur compétences ({len(matched_skills)}/{len(required_skills) or 'N/A'}), "
        f"expérience, formation et certifications. Ce score est une aide à la décision, aucun rejet automatique n'est appliqué."
    )

    return {
        "score": score,
        "recommendation": recommendation,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "matched_experience": exp_hits,
        "matched_education": edu_hits[:5],
        "matched_certifications": cert_hits[:5],
        "strengths": strengths,
        "gaps": gaps,
        "summary": summary,
    }
