"use client";

import {
  MessageCircle,
  Users,
  User as UserIcon,
  LogOut,
  Search,
  Plus,
  Bot,
} from "lucide-react";

import type { User } from "../../types/auth";
import type { Chat } from "../../types/chat";
import { API_URL } from "../../lib/api";

interface SidebarProps {
  user: User;
  chats: Chat[];
  activeChatId: number | null;
  onSelectChat: (chat: Chat) => void;
  userStatuses: Record<
    number,
    { username: string; is_online: boolean }
  >;
  allUsers: User[];
  activeView: "chats" | "users" | "create-group" | "ai-chat";
  onChangeView: (
    view: "chats" | "users" | "create-group" | "ai-chat"
  ) => void;
  onOpenProfile: () => void;
}

export default function Sidebar({
  user,
  chats,
  activeChatId,
  onSelectChat,
  userStatuses,
  activeView,
  onChangeView,
  allUsers,
  onOpenProfile,
}: SidebarProps) {
  const getChatName = (chat: Chat) => {
    if (chat.chat_type === "group") {
      return chat.name || "Unnamed Group";
    }

    const receiverId = chat.participant_ids.find(
      (id) => id !== user.id
    );

    const receiver = allUsers.find(
      (item) => item.id === receiverId
    );

    return receiver
      ? receiver.full_name || receiver.username
      : "Unknown User";
  };

  const getChatUser = (chat: Chat) => {
    if (chat.chat_type === "group") return null;

    const receiverId = chat.participant_ids.find(
      (id) => id !== user.id
    );

    return allUsers.find((item) => item.id === receiverId) || null;
  };

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-800 bg-slate-900 md:w-80">
      <div className="flex items-center gap-3 border-b border-slate-800 p-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600">
          <MessageCircle size={24} />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white">ChatFlow</h1>
          <p className="text-xs text-slate-400">Real-time messaging</p>
        </div>
      </div>

      <div className="border-b border-slate-800 p-5">
        <button
          onClick={onOpenProfile}
          className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-slate-800"
        >
          {user.avatar_url ? (
            <img
              src={
                user.avatar_url.startsWith("http")
                  ? user.avatar_url
                  : `${API_URL}${user.avatar_url}`
              }
              alt={user.username}
              className="h-12 w-12 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold text-white">
              {user.username.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-white">
              {user.full_name || user.username}
            </p>

            <p className="truncate text-xs text-slate-400">
              {user.email}
            </p>

            <div className="mt-1 flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  user.is_online ? "bg-green-500" : "bg-slate-500"
                }`}
              />

              <span className="text-xs text-slate-400">
                {user.is_online ? "Online" : "Offline"}
              </span>
            </div>
          </div>

          <UserIcon size={18} className="shrink-0 text-slate-400" />
        </button>
      </div>

      {/* Navigation */}
      <div className="space-y-2 border-b border-slate-800 p-4">
        <button
          onClick={() => onChangeView("chats")}
          className={`flex w-full items-center gap-3 rounded-xl p-3 text-sm font-medium transition ${
            activeView === "chats"
              ? "bg-indigo-600/20 text-indigo-400"
              : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <MessageCircle size={19} />
          Conversations
          <span className="ml-auto rounded-full bg-slate-800 px-2 py-1 text-xs">
            {chats.length}
          </span>
        </button>

        <button
          onClick={() => onChangeView("users")}
          className={`flex w-full items-center gap-3 rounded-xl p-3 text-sm font-medium transition ${
            activeView === "users"
              ? "bg-indigo-600/20 text-indigo-400"
              : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Search size={19} />
          Find People
        </button>

        <button
          onClick={() => onChangeView("create-group")}
          className={`flex w-full items-center gap-3 rounded-xl p-3 text-sm font-medium transition ${
            activeView === "create-group"
              ? "bg-indigo-600/20 text-indigo-400"
              : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Plus size={19} />
          Create Group
        </button>
        <button
          onClick={() => onChangeView("ai-chat")}
          className={`flex w-full items-center gap-3 rounded-xl p-3 text-sm font-medium transition ${
            activeView === "ai-chat"
              ? "bg-indigo-600/20 text-indigo-400"
              : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Bot size={19} />
          AI Assistant
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {activeView === "chats" ? (
          <>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-400">
              Your Chats
            </h2>

            {chats.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No conversations yet.
              </p>
            ) : (
              <div className="space-y-2">
                {chats.map((chat) => {
                  const isActive = activeChatId === chat.id;
                  const isGroup = chat.chat_type === "group";

                  const onlineCount = chat.participant_ids.filter(
                    (id) => userStatuses[id]?.is_online
                  ).length;

                  return (
                    <button
                      key={chat.id}
                      onClick={() => onSelectChat(chat)}
                      className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${
                        isActive
                          ? "bg-indigo-600/20 ring-1 ring-indigo-500/40"
                          : "hover:bg-slate-800"
                      }`}
                    >
                      {isGroup ? (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-purple-600/20 text-purple-400">
                            <Users size={20} />
                          </div>
                        ) : (
                          (() => {
                            const chatUser = getChatUser(chat);

                            return chatUser?.avatar_url ? (
                              <img
                                src={
                                  chatUser.avatar_url.startsWith("http")
                                    ? chatUser.avatar_url
                                    : `${API_URL}${chatUser.avatar_url}`
                                }
                                alt={chatUser.username}
                                className="h-11 w-11 shrink-0 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-700 text-slate-300">
                                <UserIcon size={20} />
                              </div>
                            );
                          })()
                        )}

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">
                          {getChatName(chat)}
                        </p>
                        {isGroup ? (
                          <p className="text-xs text-slate-400">
                            {onlineCount} member{onlineCount !== 1 ? "s" : ""} online
                          </p>
                        ) : (
                          <p className="truncate text-xs text-slate-400">
                            {getChatUser(chat)?.bio || "Private conversation"}
                          </p>
                        )}
                      </div>

                      <span className="text-xs text-slate-500">
                        #{chat.id}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <div className="py-4 text-center">
            <Users size={28} className="mx-auto mb-3 text-indigo-400" />
            <p className="text-sm font-medium text-white">
              {activeView === "users"
                ? "Find People"
                : activeView === "create-group"
                  ? "Create Group"
                  : "AI Assistant"}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {activeView === "users"
                ? "Discover users and start conversations."
                : activeView === "create-group"
                  ? "Create a group with your friends."
                  : "Chat with your AI assistant."}
            </p>
          </div>
        )}
      </div>

      <div className="border-t border-slate-800 p-4">
        <button
          onClick={() => {
            localStorage.removeItem("access_token");
            window.location.href = "/login";
          }}
          className="flex w-full items-center gap-3 rounded-lg p-3 text-sm text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
