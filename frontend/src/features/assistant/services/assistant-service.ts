"use client";

import { apiClient } from "@/services/api-client";

export interface ChatPayload {
  message: string;
  pending_action?: Record<string, unknown> | null;
  confirm?: boolean;
}

export interface ChatResult {
  reply: string;
  sources: Array<{ id?: string; text?: string; metadata?: Record<string, string>; score?: number }>;
  actions: Array<Record<string, unknown>>;
  pending_action: Record<string, unknown> | null;
}

export const assistantService = {
  chat: (payload: ChatPayload) => apiClient.post<ChatResult>("/ai/assistant/chat", payload),
};
