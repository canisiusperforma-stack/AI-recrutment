"""Serveur MCP (Python SDK) exposant les outils recrutement.

Le serveur est optionnel au runtime (si le package `mcp` est installé).
Les outils sont utilisables directement par l'agent IA via MCPTools.
"""

from __future__ import annotations

from typing import Any

from .tools import MCPTools


def build_mcp_server():  # pragma: no cover - dépend du SDK mcp installé
    try:
        from mcp.server.fastmcp import FastMCP
    except Exception as exc:
        raise RuntimeError("MCP Python SDK non installé. Installez `mcp`. ") from exc

    mcp = FastMCP("AI Recruitment Platform")
    _tools = MCPTools()

    # Les wrappers MCP réels devront recevoir l'identité utilisateur depuis le contexte
    # d'appel sécurisé (transport/auth MCP). Ici on expose les schémas/outils.
    @mcp.tool()
    async def search_jobs(query: str = "", limit: int = 10) -> dict[str, Any]:
        """Recherche des offres publiées."""
        raise RuntimeError("Utiliser via l'API authentifiée/agent (contexte utilisateur requis)")

    @mcp.tool()
    async def get_recruitment_stats() -> dict[str, Any]:
        """Statistiques de recrutement (RH/Admin)."""
        raise RuntimeError("Utiliser via l'API authentifiée/agent (contexte utilisateur requis)")

    # Le registre canonique des handlers est MCPTools (utilisé par l'agent).
    return mcp
