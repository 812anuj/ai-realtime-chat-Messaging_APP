import { apiRequest } from "./api";

import type { User } from "../types/auth";
import type {
  Chat,
  Message,
  ChatMessageRequest,
  GroupDetails, 
} from "../types/chat";

export async function getMyProfile(token: string): Promise<User> {
  return apiRequest<User>("/users/profile", { token });
}

export async function getMyChats(token: string): Promise<Chat[]> {
  return apiRequest<Chat[]>("/chats/", { token });
}

export async function getChatMessages(
  token: string,
  chatId: number
): Promise<Message[]> {
  return apiRequest<Message[]>(
    `/chats/${chatId}/messages?skip=0&limit=50`,
    { token }
  );
}

export async function sendChatMessage(
  token: string,
  chatId: number,
  content: string
): Promise<Message> {
  const body: ChatMessageRequest = { content };

  return apiRequest<Message>(`/chats/${chatId}/messages`, {
    method: "POST",
    token,
    body,
  });
}

export async function editChatMessage(
  token: string,
  chatId: number,
  messageId: number,
  content: string
): Promise<string> {
  return apiRequest<string>(
    `/chats/${chatId}/messages/${messageId}`,
    {
      method: "PATCH",
      token,
      body: { content },
    }
  );
}

export async function deleteChatMessage(
  token: string,
  chatId: number,
  messageId: number
): Promise<unknown> {
  return apiRequest<unknown>(
    `/chats/${chatId}/messages/${messageId}`,
    {
      method: "DELETE",
      token,
    }
  );
}

// Create or find an existing private chat
export async function createPrivateChat(
  token: string,
  userId: number
): Promise<Chat> {
  return apiRequest<Chat>("/chats/private", {
    method: "POST",
    token,
    body: {
      user_id: userId,
    },
  });
}

// Create a new group chat
export async function createGroupChat(
  token: string,
  name: string,
  participantIds: number[]
): Promise<Chat> {
  return apiRequest<Chat>("/chats/group", {
    method: "POST",
    token,
    body: {
      name,
      participant_ids: participantIds,
    },
  });
}

// Get group details and members
export async function getGroupDetails(
  token: string,
  chatId: number
): Promise<GroupDetails> {
  return apiRequest<GroupDetails>(
    `/chats/${chatId}/details`,
    { token }
  );
}

// Update group name
export async function updateGroupName(
  token: string,
  chatId: number,
  name: string
): Promise<unknown> {
  return apiRequest(`/chats/${chatId}/name`, {
    method: "PATCH",
    token,
    body: { name },
  });
}

// Add a member to a group
export async function addGroupParticipant(
  token: string,
  chatId: number,
  userId: number
): Promise<unknown> {
  return apiRequest(`/chats/${chatId}/participants`, {
    method: "POST",
    token,
    body: { user_id: userId },
  });
}

// Remove a member from a group
export async function removeGroupParticipant(
  token: string,
  chatId: number,
  userId: number
): Promise<unknown> {
  return apiRequest(
    `/chats/${chatId}/participants/${userId}`,
    {
      method: "DELETE",
      token,
    }
  );
}

// Delete a group
export async function deleteGroup(
  token: string,
  chatId: number
): Promise<unknown> {
  return apiRequest(`/chats/${chatId}`, {
    method: "DELETE",
    token,
  });
}

