"use client";

import { apiClient } from "@/services/api-client";
import type { Conversation, ConversationList, Message, MessageList, Participant } from "../types";

export const messagingService = {
  listConversations: () => apiClient.get<ConversationList>("/conversations/"),
  createConversation: (participant_id: string) =>
    apiClient.post<Conversation>("/conversations/", { participant_id }),
  searchUsers: (q: string) =>
    apiClient.get<Participant[]>("/conversations/users/search", { params: { q } }),
  listMessages: (conversationId: string, page = 1) =>
    apiClient.get<MessageList>(`/conversations/${conversationId}/messages`, { params: { page, page_size: 50 } }),
  markRead: (conversationId: string) =>
    apiClient.post<{ updated: number }>(`/conversations/${conversationId}/read`),
  sendMessage: (conversationId: string, body: string, attachment_document_ids: string[] = []) =>
    apiClient.post<Message>(`/messages/${conversationId}`, { body, attachment_document_ids }),
  uploadAttachment: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient.post<import("../types").Attachment & { id: string; url?: string; type?: string; checksum?: string; version?: number; is_primary?: boolean; created_at?: string }>("/messages/attachments/upload", form);
  },
  editMessage: (messageId: string, body: string) =>
    apiClient.patch<Message>(`/messages/${messageId}`, { body }),
  deleteMessage: (messageId: string) =>
    apiClient.delete<Message>(`/messages/${messageId}`),
  react: (messageId: string, emoji: string) =>
    apiClient.post<Message>(`/messages/${messageId}/reactions`, { emoji }),
};
