export interface Chat {
  id: number;
  chat_type: string;
  name: string | null;
  created_at: string;
  participant_ids: number[];
}

export interface Message {
  id: number;
  chat_id: number;
  sender_id: number;
  sender_username: string;
  content: string;
  is_edited: boolean;
  created_at: string;
}

export interface TypingUser {
  user_id: number;
  username: string;
}

export interface ChatMessageRequest {
  content: string;
}

export interface WebSocketEvent {
  event?: string;
  message_id?: number;
  user_id?: number;
  username?: string;
  is_typing?: boolean;
  is_online?: boolean;
  content?: string;
  is_edited?: boolean;
}

export interface GroupMember {
  id: number;
  username: string;
  email: string;
  is_online: boolean;
}

export interface GroupDetails {
  id: number;
  chat_type: string;
  name: string | null;
  created_by_id: number | null;
  created_at: string;
  members: GroupMember[];
}