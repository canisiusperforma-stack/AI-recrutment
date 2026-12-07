export interface Participant {
  id: string;
  email: string;
  role: string;
  name: string;
  avatar_url?: string | null;
}

export interface Conversation {
  id: string;
  participants: Participant[];
  last_message_text: string | null;
  last_message_at: string | null;
  unread_count: number;
  created_at: string;
  updated_at: string;
}

export interface Attachment {
  document_id: string;
  filename: string;
  mime_type: string;
  size: number;
}

export interface Reaction {
  user_id: string;
  emoji: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  body: string;
  type: string;
  attachments: Attachment[];
  reply_to_id: string | null;
  reactions: Reaction[];
  delivered_to: string[];
  read_by: string[];
  edited_at: string | null;
  deleted_at: string | null;
  created_at: string;
}

export interface ConversationList {
  items: Conversation[];
  total: number;
}

export interface MessageList {
  items: Message[];
  total: number;
  page: number;
  page_size: number;
}
