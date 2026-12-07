"""Endpoints /api/v1/ai — extraction CV, matching, assistant RAG/MCP."""

from fastapi import APIRouter, BackgroundTasks

from ...api.deps import CurrentUser
from ...modules.ai.agent import RecruitmentAgent
from ...schemas.ai import CVAnalysisOut, CVValidationRequest, MatchResultOut
from ...schemas.chat import ChatRequest, ChatResponse
from ...services.ai_service import AIService

router = APIRouter(prefix="/ai", tags=["ai"])
_service = AIService()
_agent = RecruitmentAgent()


@router.post("/cv/{document_id}/analyze", response_model=CVAnalysisOut, summary="Lancer l'analyse d'un CV")
async def analyze_cv(document_id: str, user: CurrentUser, background_tasks: BackgroundTasks) -> CVAnalysisOut:
    analysis = await _service.enqueue_analysis(user, document_id)
    background_tasks.add_task(_service.run_analysis, document_id)
    return analysis


@router.get("/cv/{document_id}", response_model=CVAnalysisOut, summary="Obtenir l'analyse d'un CV")
async def get_cv_analysis(document_id: str, user: CurrentUser) -> CVAnalysisOut:
    return await _service.get_analysis(user, document_id)


@router.put("/cv/{document_id}/validate", response_model=CVAnalysisOut, summary="Valider/corriger l'extraction")
async def validate_cv(document_id: str, payload: CVValidationRequest, user: CurrentUser) -> CVAnalysisOut:
    return await _service.validate(user, document_id, payload)


@router.post("/match/{application_id}", response_model=MatchResultOut, summary="Calculer le score de matching")
async def match_application(application_id: str, user: CurrentUser) -> MatchResultOut:
    return await _service.match_application(user, application_id)


@router.get("/match/{application_id}", response_model=MatchResultOut, summary="Obtenir le résultat de matching")
async def get_match(application_id: str, user: CurrentUser) -> MatchResultOut:
    return await _service.get_match(user, application_id)


@router.post("/assistant/chat", response_model=ChatResponse, summary="Chat assistant IA (RAG + MCP)")
async def assistant_chat(payload: ChatRequest, user: CurrentUser) -> ChatResponse:
    result = await _agent.chat(user, payload.message, payload.pending_action, payload.confirm)
    return ChatResponse(**result)
