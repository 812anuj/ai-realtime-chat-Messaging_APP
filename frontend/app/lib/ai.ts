import { apiRequest } from "./api";

import type {
  AIConversation,
  AIMessage,
} from "../types/ai";

// Get all AI conversations
export async function getAIConversations(
  token: string
): Promise<AIConversation[]> {
  return apiRequest<AIConversation[]>("/ai/conversations", {
    token,
  });
}

// Create a new AI conversation
export async function createAIConversation(
  token: string,
  title: string | null = null
): Promise<AIConversation> {
  return apiRequest<AIConversation>("/ai/conversations", {
    method: "POST",
    token,
    body: { title },
  });
}

// Get conversation message history
export async function getAIMessages(
  token: string,
  conversationId: number
): Promise<AIMessage[]> {
  return apiRequest<AIMessage[]>(
    `/ai/conversations/${conversationId}/messages?skip=0&limit=100`,
    { token }
  );
}

// Send message to AI
export async function sendAIMessage(
  token: string,
  conversationId: number,
  content: string
): Promise<AIMessage[]> {
  return apiRequest<AIMessage[]>(
    `/ai/conversations/${conversationId}/messages`,
    {
      method: "POST",
      token,
      body: { content },
    }
  );
}

// Delete AI conversation
export async function deleteAIConversation(
  token: string,
  conversationId: number
): Promise<unknown> {
  return apiRequest(
    `/ai/conversations/${conversationId}`,
    {
      method: "DELETE",
      token,
    }
  );
}
