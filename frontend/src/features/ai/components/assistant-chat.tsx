"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Bot, Check, FileSearch, SendHorizontal, ShieldAlert, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useSession } from "@/features/auth/hooks/useSession";
import { assistantService, type ChatResult } from "@/features/assistant/services/assistant-service";

type Msg = { role: "user" | "assistant"; content: string; sources?: ChatResult["sources"]; actions?: ChatResult["actions"] };

const candidateSuggestions = [
  "Cherche des offres Python à Paris",
  "Comment préparer un entretien ?",
  "Comment améliorer mon CV ?",
  "Montre mes candidatures",
];

const hrSuggestions = [
  "Donne-moi les statistiques de recrutement",
  "Cherche des candidats Python",
  "Cherche des offres backend",
  "Montre les conversations",
];

export function AssistantChat() {
  const { user } = useSession();
  const isHr = user?.role === "RH" || user?.role === "ADMIN";
  const suggestions = isHr ? hrSuggestions : candidateSuggestions;
  const subtitle = isHr
    ? "Assistant RH : recherche candidats/offres, analyse et actions sécurisées."
    : "Assistant candidat : offres, entretien, CV et suivi de candidatures.";

  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: `Bonjour. ${subtitle} Je m'appuie sur les données autorisées (RAG) et les outils MCP.` },
  ]);
  const [input, setInput] = useState("");
  const [pendingAction, setPendingAction] = useState<Record<string, unknown> | null>(null);

  const chat = useMutation({
    mutationFn: assistantService.chat,
    onSuccess: (result) => {
      setMessages((prev) => [...prev, { role: "assistant", content: result.reply, sources: result.sources, actions: result.actions }]);
      setPendingAction(result.pending_action);
    },
    onError: () => {
      setMessages((prev) => [...prev, { role: "assistant", content: "Le service assistant est momentanément indisponible. Vérifiez que le backend est démarré." }]);
    },
  });

  const send = (text?: string) => {
    const message = (text ?? input).trim();
    if (!message || chat.isPending) return;
    setMessages((prev) => [...prev, { role: "user", content: message }]);
    setInput("");
    chat.mutate({ message, pending_action: pendingAction, confirm: false });
  };

  const confirm = (yes: boolean) => {
    if (!pendingAction) return;
    const label = yes ? "Oui, confirme cette action." : "Non, annule l'action.";
    setMessages((prev) => [...prev, { role: "user", content: label }]);
    chat.mutate({ message: label, pending_action: pendingAction, confirm: yes });
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Assistant IA</span>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{isHr ? "Assistant RH" : "Assistant candidat"}</h1>
        <p className="mt-2 text-sm text-muted">{subtitle}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="flex min-h-[560px] flex-col p-0">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${msg.role === "user" ? "bg-primary text-white" : "bg-surface-muted"}`}>
                  {msg.role === "assistant" && <div className="mb-2 flex items-center gap-2 text-xs font-medium text-primary"><Bot className="h-3.5 w-3.5" /> Assistant</div>}
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 border-t border-border/50 pt-2">
                      <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted"><FileSearch className="h-3 w-3" /> Sources RAG</p>
                      <div className="flex flex-wrap gap-1">
                        {msg.sources.map((s, idx) => (
                          <Badge key={idx} tone="outline">{String(s.metadata?.title || s.metadata?.filename || s.metadata?.source_type || "source")}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-2 text-[10px] text-muted">Action : {String((msg.actions[0] as Record<string, unknown>).action || "outil")}</div>
                  )}
                </div>
              </div>
            ))}
            {chat.isPending && <div className="text-xs text-muted">L&apos;assistant réfléchit...</div>}
          </div>

          {pendingAction && (
            <div className="border-t border-border bg-warning/10 p-4">
              <p className="flex items-center gap-2 text-sm font-medium"><ShieldAlert className="h-4 w-4 text-warning" /> Confirmation requise</p>
              <p className="mt-1 text-xs text-muted">{String(pendingAction.summary || "Action sensible")}. Aucune exécution sans confirmation.</p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" onClick={() => confirm(true)}><Check className="h-4 w-4" /> Confirmer</Button>
                <Button size="sm" variant="outline" onClick={() => confirm(false)}><X className="h-4 w-4" /> Annuler</Button>
              </div>
            </div>
          )}

          <div className="border-t border-border p-4">
            <div className="flex gap-2">
              <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Posez votre question..." onKeyDown={(e) => { if (e.key === "Enter") send(); }} aria-label="Message assistant" />
              <Button onClick={() => send()} disabled={chat.isPending} aria-label="Envoyer"><SendHorizontal className="h-4 w-4" /></Button>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-4">
            <p className="text-sm font-semibold">Suggestions</p>
            <div className="mt-3 space-y-2">
              {suggestions.map((s) => (
                <button key={s} onClick={() => send(s)} className="w-full rounded-xl border border-border px-3 py-2 text-left text-xs hover:bg-surface-muted">
                  {s}
                </button>
              ))}
            </div>
          </Card>
          <Card className="p-4">
            <p className="text-sm font-semibold">Sécurité</p>
            <ul className="mt-2 space-y-1 text-xs text-muted">
              <li>• Réponses basées sur les données autorisées.</li>
              <li>• Actions sensibles avec confirmation.</li>
              <li>• Isolation candidat/RH/Admin.</li>
              <li>• Journalisation des actions MCP.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
