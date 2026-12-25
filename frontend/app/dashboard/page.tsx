"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, AlertCircle } from "lucide-react";

import Sidebar from "../components/layout/Sidebar";
import ChatWindow from "../components/chat/ChatWindow";
import UserList from "../components/users/UserList";
import CreateGroup from "../components/groups/CreateGroup";
import GroupDetails from "../components/groups/GroupDetails";
import AIChat from "../components/ai/AIChat";
import ProfileSettings from "../components/profile/ProfileSettings";

import { getAllUsers } from "../lib/users";
import {
  getMyProfile,
  getMyChats,
  getChatMessages,
  sendChatMessage,
  editChatMessage,
  deleteChatMessage,
  createPrivateChat,
} from "../lib/chat";

import type { User } from "../types/auth";
import type { Chat, Message, TypingUser } from "../types/chat";

const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL || "ws://127.0.0.1:8000";

export default function DashboardPage() {
  const router = useRouter();
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [activeView, setActiveView] = useState<
    "chats" | "users" | "create-group" | "ai-chat"
  >("chats");
  const [showProfileSettings, setShowProfileSettings] = useState(false);
  const [token, setToken] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChat, setActiveChat] = useState<Chat | null>(null);
  const [showGroupDetails, setShowGroupDetails] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const [userStatuses, setUserStatuses] = useState<
    Record<number, { username: string; is_online: boolean }>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const socketRef = useRef<WebSocket | null>(null);

  // Load authentication, profile and chats
  useEffect(() => {
    const accessToken = localStorage.getItem("access_token");

    if (!accessToken) {
      router.replace("/login");
      return;
    }

    setToken(accessToken);

    const loadDashboard = async () => {
      try {
        const [profileData, chatData, usersData] = await Promise.all([
          getMyProfile(accessToken),
          getMyChats(accessToken),
          getAllUsers(accessToken, 0, 100),
        ]);

        setUser(profileData);
        setChats(chatData);
        setAllUsers(usersData);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to load dashboard.";

        setError(message);
      } finally {
        setLoading(false);
      }
    };

    void loadDashboard();
  }, [router]);

  // Select conversation and load messages
  const handleSelectChat = useCallback(
    async (chat: Chat) => {
      setActiveChat(chat);
      setShowGroupDetails(false);
      setMessages([]);
      setTypingUsers([]);
      setError("");

      try {
        const data = await getChatMessages(token, chat.id);

        setMessages(
          [...data].sort(
            (a, b) =>
              new Date(a.created_at).getTime() -
              new Date(b.created_at).getTime()
          )
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load messages."
        );
      }
    },
    [token]
  );

  

  const handleStartPrivateChat = async (selectedUser: User) => {
    if (!token) return;

    try {
      setError("");

      const privateChat = await createPrivateChat(
        token,
        selectedUser.id
      );

      const updatedChats = await getMyChats(token);
      setChats(updatedChats);

      setActiveView("chats");

      await handleSelectChat(privateChat);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start private chat."
      );
    }
  };

  const handleGroupCreated = async () => {
    const updatedChats = await getMyChats(token);

    setChats(updatedChats);
    setActiveView("chats");
  };

  const handleGroupDeleted = async () => {
    const updatedChats = await getMyChats(token);

    setChats(updatedChats);
    setActiveChat(null);
    setMessages([]);
    setTypingUsers([]);
    setShowGroupDetails(false);
    setActiveView("chats");
    setError("");
  };

  // Connect WebSocket
  useEffect(() => {
    if (!token || !activeChat) return;

    const socket = new WebSocket(
      `${WS_URL}/chats/ws/${activeChat.id}?token=${encodeURIComponent(token)}`
    );

    socketRef.current = socket;

    socket.onopen = () => {
  console.log("WebSocket connected successfully");

  setUser((previous) =>
    previous ? { ...previous, is_online: true } : previous
  );
};

    socket.onmessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as Partial<Message> & {
            event?: string;
            message_id?: number;
            user_id?: number;
            username?: string;
            is_typing?: boolean;
            is_online?: boolean;
          };

        // New message
        if (!data.event && data.id !== undefined) {
          const newMessage = data as Message;

          if (newMessage.chat_id !== activeChat.id) return;

          setMessages((previous) => {
            if (previous.some((item) => item.id === newMessage.id)) {
              return previous;
            }

            return [...previous, newMessage];
          });
        }

        // Typing start / stop events
        if (
          data.event === "typing" ||
          data.event === "typing_start" ||
          data.event === "typing_stop"
        ) {
          if (data.user_id === undefined) return;

          const isTyping =
            typeof data.is_typing === "boolean"
              ? data.is_typing
              : data.event !== "typing_stop";

          setTypingUsers((previous) => {
            if (isTyping) {
              if (previous.some((item) => item.user_id === data.user_id)) {
                return previous;
              }

              return [
                ...previous,
                {
                  user_id: data.user_id!,
                  username: data.username || "Someone",
                },
              ];
            }

            return previous.filter(
              (item) => item.user_id !== data.user_id
            );
          });
        }
        
        // Online / Offline status events
        if (
          data.event === "user_status" &&
          data.user_id !== undefined &&
          typeof data.is_online === "boolean"
        ) {console.log("Received user status:", {
  user_id: data.user_id,
  username: data.username,
  is_online: data.is_online,
});
          setUserStatuses((previous) => ({
            ...previous,
            [data.user_id!]: {
              username: data.username || "Unknown",
              is_online: data.is_online!,
            },
            
          }));
        }
        // Edited message
        if (data.event === "message_edited" && data.message_id) {
          setMessages((previous) =>
            previous.map((item) =>
              item.id === data.message_id
                ? {
                    ...item,
                    content: data.content ?? item.content,
                    is_edited: data.is_edited ?? true,
                  }
                : item
            )
          );
        }

        // Deleted message
        if (data.event === "message_deleted" && data.message_id) {
          setMessages((previous) =>
            previous.filter((item) => item.id !== data.message_id)
          );
        }
      } catch (err) {
        console.error("WebSocket message error:", err);
      }
    };

    socket.onerror = () => {
      console.error("WebSocket connection error.");
    };

    return () => {
      socket.close();

      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [token, activeChat]);

  // Send typing event through WebSocket
  const handleTyping = useCallback((isTyping: boolean) => {
    const socket = socketRef.current;

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return;
    }

    socket.send(
      JSON.stringify({
        event: isTyping ? "typing_start" : "typing_stop",
      })
    );
  }, []);

  // Send message through REST API
  const handleSendMessage = async (content: string) => {
    if (!activeChat || !token) return;

    const sentMessage = await sendChatMessage(
      token,
      activeChat.id,
      content
    );

    setMessages((previous) => {
      if (previous.some((item) => item.id === sentMessage.id)) {
        return previous;
      }

      return [...previous, sentMessage];
    });
  };

  const handleEditMessage = async (
    messageId: number,
    content: string
  ) => {
    if (!activeChat || !token) return;

    await editChatMessage(
      token,
      activeChat.id,
      messageId,
      content
    );

    setMessages((previous) =>
      previous.map((item) =>
        item.id === messageId
          ? {
              ...item,
              content,
              is_edited: true,
            }
          : item
      )
    );
  };

  const handleDeleteMessage = async (messageId: number) => {
    if (!activeChat || !token) return;

    await deleteChatMessage(
      token,
      activeChat.id,
      messageId
    );

    setMessages((previous) =>
      previous.filter((item) => item.id !== messageId)
    );
  };

  const handleProfileUpdated = (updatedUser: User) => {
    setUser(updatedUser);
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle className="animate-spin text-indigo-500" size={36} />
          <p className="text-sm text-slate-400">
            Loading your dashboard...
          </p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
        <div className="max-w-md text-center">
          <AlertCircle className="mx-auto mb-3 text-red-400" size={36} />
          <h2 className="text-xl font-semibold">
            Unable to load dashboard
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            {error || "Please sign in again."}
          </p>
          <button
            onClick={() => router.replace("/login")}
            className="mt-5 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold hover:bg-indigo-500"
          >
            Go to Login
          </button>
        </div>
      </main>
    );
  }

  return (
  <main className="flex h-screen overflow-hidden bg-slate-950 text-white">
    <Sidebar
      user={user}
      chats={chats}
      activeChatId={activeChat?.id ?? null}
      onSelectChat={handleSelectChat}
      userStatuses={userStatuses}
      activeView={activeView}
      onChangeView={setActiveView}
      allUsers={allUsers}
      onOpenProfile={() => setShowProfileSettings(true)}
    />

    <div className="flex min-w-0 flex-1 flex-col">
      {error && (
        <div className="border-b border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-400">
          {error}
        </div>
      )}

      {activeView === "ai-chat" ? (
  <AIChat token={token} />
) : activeView === "users" ? (
  <UserList
    token={token}
    onStartChat={handleStartPrivateChat}
  />
) : activeView === "create-group" ? (
  <CreateGroup
    token={token}
    onGroupCreated={handleGroupCreated}
    onCancel={() => setActiveView("chats")}
  />
) : showGroupDetails && activeChat?.chat_type === "group" ? (
  <GroupDetails
    token={token}
    chatId={activeChat.id}
    currentUserId={user.id}
    onClose={() => setShowGroupDetails(false)}
    onGroupDeleted={handleGroupDeleted}
  />
) : (
  <ChatWindow
    chat={activeChat}
    messages={messages}
    currentUserId={user.id}
    typingUsers={typingUsers}
    onSendMessage={handleSendMessage}
    onTyping={handleTyping}
    onEditMessage={handleEditMessage}
    onDeleteMessage={handleDeleteMessage}
    receiverName={
      allUsers.find(
        (item) =>
          item.id === activeChat?.participant_ids.find(
            (id) => id !== user.id
          )
      )?.full_name ||
      allUsers.find(
        (item) =>
          item.id === activeChat?.participant_ids.find(
            (id) => id !== user.id
          )
      )?.username ||
      ""
    }
    onOpenGroupDetails={() => setShowGroupDetails(true)}
  />
)}
    </div>
    {showProfileSettings && (
      <ProfileSettings
        user={user}
        token={token}
        onClose={() => setShowProfileSettings(false)}
        onUpdated={handleProfileUpdated}
      />
    )}
  </main>
);}