
export interface AIConversation {
  id: number;
  user_id: number;
  title: string | null;
  created_at: string;
}

export interface AIMessage {
  id: number;
  conversation_id: number;
  role: "user" | "assistant" | string;
  content: string;
  created_at: string;
}

export interface AIConversationCreate {
  title?: string | null;
}

export interface AIMessageCreate {
  content: string;
}
