"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  Send,
  MessageCircle,
  Users,
  Pencil,
  Trash2,
  Check,
  X,
  Info,
} from "lucide-react";

import type { Chat, Message, TypingUser } from "../../types/chat";

interface ChatWindowProps {
  chat: Chat | null;
  messages: Message[];
  currentUserId: number;
  typingUsers: TypingUser[];
  receiverName: string;
  onSendMessage: (content: string) => Promise<void>;
  onTyping: (isTyping: boolean) => void;
  onEditMessage: (messageId: number, content: string) => Promise<void>;
  onDeleteMessage: (messageId: number) => Promise<void>;
  onOpenGroupDetails?: () => void;
}

export default function ChatWindow({
  chat,
  messages,
  currentUserId,
  typingUsers,
  receiverName,
  onSendMessage,
  onTyping,
  onEditMessage,
  onDeleteMessage,
  onOpenGroupDetails,
}: ChatWindowProps) {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [editingMessageId, setEditingMessageId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }
    };
  }, []);

  const handleMessageChange = (value: string) => {
    setMessage(value);

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }

    if (value.trim()) {
      onTyping(true);

      typingTimerRef.current = setTimeout(() => {
        onTyping(false);
      }, 1000);
    } else {
      onTyping(false);
    }
  };

  const handleEditSubmit = async (messageId: number) => {
    const content = editContent.trim();

    if (!content || actionLoading) return;

    setActionLoading(true);

    try {
      await onEditMessage(messageId, content);
      setEditingMessageId(null);
      setEditContent("");
    } catch (error) {
      console.error("Unable to edit message:", error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (messageId: number) => {
    if (actionLoading) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this message?"
    );

    if (!confirmed) return;

    setActionLoading(true);

    try {
      await onDeleteMessage(messageId);
    } catch (error) {
      console.error("Unable to delete message:", error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const content = message.trim();

    if (!content || sending) return;

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    onTyping(false);
    setSending(true);

    try {
      await onSendMessage(content);
      setMessage("");
    } finally {
      setSending(false);
    }
  };

  if (!chat) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-slate-950 p-6 text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-indigo-600/10 text-indigo-400">
          <MessageCircle size={38} />
        </div>

        <h2 className="text-xl font-semibold text-white">
          Welcome to ChatFlow
        </h2>

        <p className="mt-2 max-w-sm text-sm text-slate-400">
          Select a conversation from the sidebar to start messaging.
        </p>
      </div>
    );
  }

  const isGroup = chat.chat_type === "group";

  const otherTypingUsers = typingUsers.filter(
    (typingUser) => typingUser.user_id !== currentUserId
  );

  return (
    <section className="flex min-h-0 flex-1 flex-col bg-slate-950">
      {/* Chat header */}
        <header className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                isGroup
                  ? "bg-purple-600/20 text-purple-400"
                  : "bg-indigo-600/20 text-indigo-400"
              }`}
            >
              {isGroup ? <Users size={21} /> : <MessageCircle size={21} />}
            </div>

            <div className="min-w-0">
              <h2 className="truncate font-semibold text-white">
                {isGroup
                  ? chat.name || "Unnamed Group"
                  : receiverName || "Unknown User"}
              </h2>

              <p className="text-xs text-slate-400">
                {isGroup ? "Group conversation" : "Private conversation"}
              </p>
            </div>
          </div>

          {isGroup && onOpenGroupDetails && (
            <button
              type="button"
              onClick={onOpenGroupDetails}
              className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              <Info size={17} />
              <span className="hidden sm:inline">Group Info</span>
            </button>
          )}
        </header>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-slate-500">
              No messages yet. Start the conversation!
            </p>
          </div>
        ) : (
          messages.map((item) => {
            const isMine = item.sender_id === currentUserId;

            return (
              <div
                key={item.id}
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 sm:max-w-[65%] ${
                    isMine
                      ? "rounded-br-sm bg-indigo-600 text-white"
                      : "rounded-bl-sm border border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                >
                  {!isMine && (
                    <p className="mb-1 text-xs font-semibold text-indigo-300">
                      {item.sender_username}
                    </p>
                  )}

                  {editingMessageId === item.id ? (
                    <div className="min-w-[220px] space-y-2">
                      <textarea
                        value={editContent}
                        onChange={(event) => setEditContent(event.target.value)}
                        rows={3}
                        autoFocus
                        className="w-full resize-none rounded-lg border border-indigo-400 bg-slate-900 p-2 text-sm text-white outline-none"
                      />

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMessageId(null);
                            setEditContent("");
                          }}
                          disabled={actionLoading}
                          className="rounded-lg bg-slate-700 p-2 text-slate-200 hover:bg-slate-600"
                          aria-label="Cancel editing"
                        >
                          <X size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleEditSubmit(item.id)}
                          disabled={!editContent.trim() || actionLoading}
                          className="rounded-lg bg-indigo-600 p-2 text-white hover:bg-indigo-500 disabled:opacity-50"
                          aria-label="Save edited message"
                        >
                          <Check size={15} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap break-words text-sm">
                      {item.content}
                    </p>
                  )}

                  <div className={`mt-2 flex items-center justify-end gap-2 text-[10px] ${
  isMine ? "text-indigo-200" : "text-slate-400"
}`}>
  {item.is_edited && <span>Edited</span>}

  <time dateTime={item.created_at}>
    {new Date(item.created_at).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })}
  </time>
</div>

{isMine && editingMessageId !== item.id && (
  <div className="mt-2 flex justify-end gap-2 border-t border-white/10 pt-2">
    <button
      type="button"
      onClick={() => {
        setEditingMessageId(item.id);
        setEditContent(item.content);
      }}
      disabled={actionLoading}
      className="rounded-md p-1.5 text-indigo-200 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
      aria-label="Edit message"
      title="Edit message"
    >
      <Pencil size={14} />
    </button>

    <button
      type="button"
      onClick={() => void handleDelete(item.id)}
      disabled={actionLoading}
      className="rounded-md p-1.5 text-red-300 transition hover:bg-white/10 hover:text-red-200 disabled:opacity-50"
      aria-label="Delete message"
      title="Delete message"
    >
      <Trash2 size={14} />
    </button>
  </div>
)}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Typing indicator */}
      {otherTypingUsers.length > 0 && (
        <div className="px-5 pb-2 text-xs text-indigo-400">
          {otherTypingUsers.length === 1
            ? `${otherTypingUsers[0].username} is typing...`
            : `${otherTypingUsers.length} people are typing...`}
        </div>
      )}

      {/* Message input */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-3 border-t border-slate-800 bg-slate-900 p-4"
      >
        <input
          type="text"
          value={message}
          onChange={(event) => handleMessageChange(event.target.value)}
          placeholder="Write a message..."
          className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-indigo-500"
        />

        <button
          type="submit"
          disabled={!message.trim() || sending}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Send message"
        >
          <Send size={18} />
        </button>
      </form>
    </section>
  );
}
