"""Agent IA recrutement (RAG + outils MCP) avec garde-fous."""

from __future__ import annotations

import re
from typing import Any

from ...core.constants import Role
from ...models.user import User
from ..mcp.tools import MCPTools
from ..rag.service import RAGService

SENSITIVE_ACTIONS = {"create_job", "update_application_status", "schedule_interview", "send_message"}


class RecruitmentAgent:
    def __init__(self) -> None:
        self.rag = RAGService()
        self.tools = MCPTools()

    async def chat(self, user: User, message: str, pending_action: dict[str, Any] | None = None, confirm: bool = False) -> dict[str, Any]:
        # 1) Confirmation d'une action sensible en attente
        if pending_action and confirm:
            result = await self._execute_action(user, pending_action, confirmed=True)
            return {
                "reply": self._format_action_result(pending_action.get("action"), result),
                "sources": [],
                "actions": [{"action": pending_action.get("action"), "result": result}],
                "pending_action": None,
            }
        if pending_action and not confirm:
            return {
                "reply": "Action annulée. Je n'exécute aucune action sensible sans confirmation explicite.",
                "sources": [],
                "actions": [],
                "pending_action": None,
            }

        intent = self._detect_intent(user, message)
        sources = await self._rag_sources(user, message) if intent.get("use_rag") else []

        # 2) Action sensible => demander confirmation
        if intent["action"] in SENSITIVE_ACTIONS:
            action = {"action": intent["action"], "args": intent.get("args", {}), "summary": intent.get("summary", "")}
            return {
                "reply": f"Je peux faire cette action : {action['summary']}\n\nConfirmez-vous ? (répondez par oui pour confirmer, non pour annuler). Aucune action sensible n'est exécutée sans confirmation.",
                "sources": sources,
                "actions": [],
                "pending_action": action,
            }

        # 3) Action lecture
        if intent["action"] != "rag_answer":
            result = await self._execute_action(user, {"action": intent["action"], "args": intent.get("args", {})}, confirmed=False)
            reply = self._format_action_result(intent["action"], result, sources=sources)
            return {"reply": reply, "sources": sources, "actions": [{"action": intent["action"], "result": result}], "pending_action": None}

        # 4) Réponse RAG / conseil
        reply = self._compose_answer(user, message, sources)
        return {"reply": reply, "sources": sources, "actions": [], "pending_action": None}

    def _detect_intent(self, user: User, message: str) -> dict[str, Any]:
        m = message.lower().strip()
        # actions sensibles
        if user.role in {Role.RH, Role.ADMIN} and ("offre" in m or "job" in m) and any(w in m for w in ["creer", "cr?e", "cree", "cr?er", "publier", "publie", "nouvelle offre", "nouvel"]):
            return {"action": "create_job", "summary": "Créer une offre d'emploi", "args": self._extract_job_args(message), "use_rag": False}
        if user.role in {Role.RH, Role.ADMIN} and re.search(r"\b(statut|changer|passer)\b.*\b(candidature|application)\b", m):
            return {"action": "update_application_status", "summary": "Mettre à jour le statut d'une candidature", "args": self._extract_status_args(message), "use_rag": False}
        if user.role in {Role.RH, Role.ADMIN} and re.search(r"\b(planifier|programmer)\b.*\b(entretien|interview)\b", m):
            return {"action": "schedule_interview", "summary": "Planifier un entretien", "args": {}, "use_rag": False}
        if re.search(r"\b(envoyer|envoie)\b.*\b(message)\b", m):
            return {"action": "send_message", "summary": "Envoyer un message", "args": {}, "use_rag": False}

        # lectures/outils
        if re.search(r"\b(offres?|jobs?)\b", m) and re.search(r"\b(cherche|recherche|trouve|disponible|liste)\b", m):
            return {"action": "search_jobs", "args": {"query": self._extract_query(message)}, "use_rag": True}
        if user.role in {Role.RH, Role.ADMIN} and re.search(r"\b(candidat|candidats|profil)\b", m) and re.search(r"\b(cherche|recherche|trouve|liste)\b", m):
            return {"action": "search_candidates", "args": {"query": self._extract_query(message)}, "use_rag": False}
        if user.role in {Role.RH, Role.ADMIN} and re.search(r"\b(stat|rapport|kpi|recrutement)\b", m):
            return {"action": "get_recruitment_stats", "args": {}, "use_rag": False}
        if re.search(r"\b(mes candidatures|candidatures)\b", m):
            return {"action": "get_candidate_applications", "args": {}, "use_rag": False}
        if re.search(r"\b(conversations?|messages?)\b", m):
            return {"action": "get_conversations", "args": {}, "use_rag": False}

        return {"action": "rag_answer", "args": {}, "use_rag": True}

    def _extract_query(self, message: str) -> str:
        # retire mots de commande simples
        cleaned = re.sub(r"(?i)\b(cherche|recherche|trouve|liste|les|des|offres?|jobs?|candidats?|profils?|de|du|d'|pour|un|une|moi)\b", " ", message)
        cleaned = re.sub(r"\s+", " ", cleaned).strip(" :?-")
        return cleaned[:80]

    def _extract_job_args(self, message: str) -> dict[str, Any]:
        # Extraction minimale; l'UI/API peut fournir un payload structuré.
        title = self._extract_query(message) or "Nouveau poste"
        return {"title": title, "company_name": "Entreprise", "description": "Description à compléter.", "required_skills": []}

    def _extract_status_args(self, message: str) -> dict[str, Any]:
        m = message.lower()
        status = "UNDER_REVIEW"
        for candidate in ["submitted", "under_review", "shortlisted", "interview", "accepted", "rejected"]:
            if candidate.lower() in m:
                status = candidate.upper()
        app_id = re.search(r"\b([a-f0-9]{24})\b", message)
        return {"application_id": app_id.group(1) if app_id else "", "status": status}

    async def _rag_sources(self, user: User, message: str) -> list[dict[str, Any]]:
        try:
            return await self.rag.search(user, message, k=4)
        except Exception:  # noqa: BLE001
            return []

    async def _execute_action(self, user: User, action: dict[str, Any], confirmed: bool) -> dict[str, Any]:
        name = action.get("action")
        args = action.get("args", {})
        if name == "search_jobs":
            return await self.tools.search_jobs(user, query=args.get("query", ""), limit=5)
        if name == "search_candidates":
            return await self.tools.search_candidates(user, query=args.get("query", ""), limit=5)
        if name == "get_recruitment_stats":
            return await self.tools.get_recruitment_stats(user)
        if name == "get_candidate_applications":
            return await self.tools.get_candidate_applications(user, args.get("candidate_id"))
        if name == "get_conversations":
            return await self.tools.get_conversations(user)
        if name == "create_job":
            return await self.tools.create_job(user, args, confirmed=confirmed)
        if name == "update_application_status":
            return await self.tools.update_application_status(user, args.get("application_id", ""), args.get("status", "UNDER_REVIEW"), args.get("note"), confirmed=confirmed)
        if name == "schedule_interview":
            return await self.tools.schedule_interview(user, args, confirmed=confirmed)
        if name == "send_message":
            return await self.tools.send_message(user, args.get("conversation_id", ""), args.get("body", ""), confirmed=confirmed)
        return {"error": "Action inconnue"}

    def _compose_answer(self, user: User, message: str, sources: list[dict[str, Any]]) -> str:
        m = message.lower()
        if "entretien" in m:
            base = "Pour préparer l'entretien : relisez l'offre, préparez 2-3 exemples concrets (STAR), anticipez les questions techniques liées aux compétences demandées, et préparez des questions sur l'équipe et les attentes."
        elif "cv" in m:
            base = "Pour améliorer votre CV : mettez en avant les compétences clés de l'offre, quantifiez vos résultats, clarifiez les dates/technologies, et gardez un format lisible (PDF)."
        elif "offre" in m or "job" in m:
            base = "Je peux vous aider à analyser une offre. Précisez le poste ou les compétences visées, et je m'appuie sur les offres indexées."
        elif user.role in {Role.RH, Role.ADMIN}:
            base = "Je peux rechercher des candidats/offres, résumer des profils, expliquer un score de matching, ou générer des statistiques de recrutement. Précisez votre besoin."
        else:
            base = "Je peux vous aider sur les offres, la préparation d'entretien, l'amélioration de CV et le suivi de candidatures."

        if sources:
            refs = []
            for s in sources[:3]:
                md = s.get("metadata", {})
                label = md.get("title") or md.get("filename") or md.get("source_type") or "source"
                refs.append(f"- {label} ({md.get('source_type','doc')})")
            return base + "\n\nSources utilisées (RAG) :\n" + "\n".join(refs)
        return base + "\n\nAucune source documentaire pertinente n'a été retrouvée pour cette question (ou index vide)."

    def _format_action_result(self, action: str | None, result: dict[str, Any], sources: list[dict[str, Any]] | None = None) -> str:
        if result.get("status") == "confirmation_required":
            return f"Confirmation requise : {result.get('summary')}\n{result.get('message')}"
        if "error" in result:
            return f"Impossible d'exécuter l'action ({action}) : {result['error']}"
        if action == "search_jobs":
            items = result.get("items", [])
            if not items:
                return "Aucune offre trouvée."
            lines = [f"- {j['title']} ({j.get('company','')}) — {j.get('location','')}" for j in items[:5]]
            return "Offres trouvées :\n" + "\n".join(lines)
        if action == "search_candidates":
            items = result.get("items", [])
            if not items:
                return "Aucun candidat trouvé dans votre périmètre."
            lines = [f"- {c['name']} ({c.get('email','')})" for c in items[:5]]
            return "Candidats trouvés :\n" + "\n".join(lines)
        if action == "get_recruitment_stats":
            return f"Statistiques recrutement : total={result.get('total',0)}, par statut={result.get('by_status',{})}."
        if action == "get_candidate_applications":
            items = result.get("items", [])
            if not items:
                return "Aucune candidature trouvée."
            return "Candidatures :\n" + "\n".join([f"- {i['id'][:8]}… statut={i['status']} score={i.get('ai_score')}" for i in items[:8]])
        if action == "get_conversations":
            return f"Vous avez {result.get('total',0)} conversation(s)."
        if action in SENSITIVE_ACTIONS:
            return f"Action {action} exécutée : {result}"
        if sources:
            return self._compose_answer(User(email="", password_hash="", role=Role.CANDIDATE), "", sources)  # fallback
        return str(result)
