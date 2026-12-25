"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  Children,
  isValidElement,
} from "react";

import type {
  KeyboardEvent,
  ReactNode,
} from "react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

import "highlight.js/styles/github-dark.css";

import {
  Bot,
  Plus,
  Send,
  Trash2,
  MessageSquare,
  LoaderCircle,
  AlertCircle,
  Sparkles,
  User,
  Copy,
  Check,
} from "lucide-react";

import type { AIConversation, AIMessage } from "../../types/ai";

import {
  getAIConversations,
  createAIConversation,
  getAIMessages,
  sendAIMessage,
  deleteAIConversation,
} from "../../lib/ai";

interface AIChatProps {
  token: string;
}

// Code block with copy functionality
function CodeBlock({ children }: { children: ReactNode }) {
  const [copied, setCopied] = useState(false);

  const codeElement = Children.toArray(children).find(
    (child) => isValidElement(child)
  );

  const codeProps =
    codeElement && isValidElement<{
      className?: string;
      children?: ReactNode;
    }>(codeElement)
      ? codeElement.props
      : null;

  const codeText = codeProps
    ? Children.toArray(codeProps.children)
        .map((child) =>
          typeof child === "string" || typeof child === "number"
            ? String(child)
            : ""
        )
        .join("")
    : "";

  const language =
    codeProps?.className?.match(/language-(\w+)/)?.[1] || "code";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      console.error("Unable to copy code.");
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-slate-700 bg-[#0d1117]">
      <div className="flex items-center justify-between border-b border-slate-700 bg-slate-800/70 px-4 py-2">
        <span className="text-xs font-medium text-slate-400">
          {language}
        </span>

        <button
          onClick={() => void handleCopy()}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-slate-400 transition hover:bg-slate-700 hover:text-white"
          title="Copy code"
        >
          {copied ? (
            <>
              <Check size={14} className="text-green-400" />
              <span className="text-green-400">Copied!</span>
            </>
          ) : (
            <>
              <Copy size={14} />
              Copy code
            </>
          )}
        </button>
      </div>

      <pre className="overflow-x-auto p-4 text-sm leading-6">
        {children}
      </pre>
    </div>
  );
}

// Render Markdown in AI responses
function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="markdown-content min-w-0 text-sm leading-7 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          h1: ({ children }) => (
            <h1 className="mb-4 mt-5 text-2xl font-bold text-white">
              {children}
            </h1>
          ),

          h2: ({ children }) => (
            <h2 className="mb-3 mt-5 text-xl font-bold text-white">
              {children}
            </h2>
          ),

          h3: ({ children }) => (
            <h3 className="mb-2 mt-4 text-lg font-semibold text-white">
              {children}
            </h3>
          ),

          p: ({ children }) => (
            <p className="mb-3 leading-7 last:mb-0">
              {children}
            </p>
          ),

          ul: ({ children }) => (
            <ul className="mb-4 ml-6 list-disc space-y-1">
              {children}
            </ul>
          ),

          ol: ({ children }) => (
            <ol className="mb-4 ml-6 list-decimal space-y-1">
              {children}
            </ol>
          ),

          li: ({ children }) => (
            <li className="pl-1">{children}</li>
          ),

          strong: ({ children }) => (
            <strong className="font-bold text-white">
              {children}
            </strong>
          ),

          blockquote: ({ children }) => (
            <blockquote className="my-4 border-l-4 border-indigo-500 bg-slate-800/60 py-2 pl-4 pr-3 italic text-slate-300">
              {children}
            </blockquote>
          ),

          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              {children}
            </a>
          ),

          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded-lg border border-slate-700">
              <table className="w-full border-collapse text-left text-sm">
                {children}
              </table>
            </div>
          ),

          thead: ({ children }) => (
            <thead className="bg-slate-800 text-white">
              {children}
            </thead>
          ),

          th: ({ children }) => (
            <th className="border-b border-slate-700 px-4 py-3 font-semibold">
              {children}
            </th>
          ),

          td: ({ children }) => (
            <td className="border-b border-slate-800 px-4 py-3">
              {children}
            </td>
          ),

          hr: () => (
            <hr className="my-5 border-slate-700" />
          ),

          pre: ({ children }) => (
            <CodeBlock>{children}</CodeBlock>
          ),

          code: ({ className, children, ...props }) => {
            const isBlock = Boolean(className);

            if (isBlock) {
              return (
                <code className={className} {...props}>
                  {children}
                </code>
              );
            }

            return (
              <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[0.9em] text-indigo-300">
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export default function AIChat({ token }: AIChatProps) {
  const [conversations, setConversations] = useState<AIConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [input, setInput] = useState("");

  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [error, setError] = useState("");

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const requestIdRef = useRef(0);

  const loadConversations = useCallback(async () => {
    const result = await getAIConversations(token);
    setConversations(result);
    return result;
  }, [token]);

  // Load conversations
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError("");

        const result = await getAIConversations(token);

        if (!cancelled) {
          setConversations(result);
          setActiveConversationId(result[0]?.id ?? null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load AI conversations."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [token]);

  // Load messages when conversation changes
  useEffect(() => {
    if (activeConversationId === null) {
      setMessages([]);
      setLoadingMessages(false);
      return;
    }

    let cancelled = false;
    const requestId = ++requestIdRef.current;

    async function loadMessages() {
      try {
        setLoadingMessages(true);
        setError("");
        setMessages([]);

        const result = await getAIMessages(
          token,
          activeConversationId!
        );

        if (!cancelled && requestId === requestIdRef.current) {
          setMessages(result);
        }
      } catch (err) {
        if (!cancelled && requestId === requestIdRef.current) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load messages."
          );
        }
      } finally {
        if (!cancelled && requestId === requestIdRef.current) {
          setLoadingMessages(false);
        }
      }
    }

    void loadMessages();

    return () => {
      cancelled = true;
    };
  }, [token, activeConversationId]);

  // Scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, sending]);

  // Create new conversation
  const handleNewConversation = async () => {
    try {
      setCreating(true);
      setError("");

      const conversation = await createAIConversation(token);

      setConversations((previous) => [
        conversation,
        ...previous,
      ]);

      setActiveConversationId(conversation.id);
      setMessages([]);
      setInput("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create conversation."
      );
    } finally {
      setCreating(false);
    }
  };

  // Switch conversation
  const handleSelectConversation = (conversationId: number) => {
    if (conversationId === activeConversationId) return;

    setError("");
    setActiveConversationId(conversationId);
  };

  // Delete conversation
  const handleDeleteConversation = async (
    conversationId: number
  ) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this AI conversation?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(conversationId);
      setError("");

      await deleteAIConversation(token, conversationId);

      const updatedConversations = await getAIConversations(token);

      setConversations(updatedConversations);

      if (activeConversationId === conversationId) {
        setMessages([]);
        setActiveConversationId(
          updatedConversations[0]?.id ?? null
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete conversation."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Send message
  const handleSendMessage = async () => {
    const content = input.trim();

    if (!content || sending) return;

    let requestConversationId = activeConversationId;

    try {
      setSending(true);
      setError("");

      if (requestConversationId === null) {
        const conversation = await createAIConversation(token);

        requestConversationId = conversation.id;

        setConversations((previous) => [
          conversation,
          ...previous,
        ]);

        setActiveConversationId(conversation.id);
      }

      setInput("");

      const response = await sendAIMessage(
        token,
        requestConversationId,
        content
      );

      setMessages((previous) => {
        const combined = [...previous];

        response.forEach((message) => {
          if (!combined.some((item) => item.id === message.id)) {
            combined.push(message);
          }
        });

        return combined;
      });

      await loadConversations();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to get an AI response."
      );

      if (requestConversationId !== null) {
        try {
          const history = await getAIMessages(
            token,
            requestConversationId
          );
          setMessages(history);
        } catch {
          // Preserve the original error.
        }
      }
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSendMessage();
    }
  };

  const activeConversation = conversations.find(
    (conversation) => conversation.id === activeConversationId
  );

  return (
    <section className="flex h-full min-h-0 bg-slate-950 text-white">

      {/* AI Conversation Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900 max-md:w-16">

        <div className="border-b border-slate-800 p-4">
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600">
              <Bot size={20} />
            </div>

            <div className="max-md:hidden">
              <h2 className="text-sm font-bold">AI Assistant</h2>
              <p className="text-[10px] text-slate-400">
                Powered by Groq
              </p>
            </div>
          </div>

          <button
            onClick={handleNewConversation}
            disabled={creating}
            title="New AI conversation"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-3 text-sm font-semibold hover:bg-indigo-500 disabled:opacity-50"
          >
            {creating ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <Plus size={17} />
            )}
            <span className="max-md:hidden">New Chat</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <p className="mb-3 px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500 max-md:hidden">
            Recent Conversations
          </p>

          {loading ? (
            <div className="flex justify-center py-5">
              <LoaderCircle className="animate-spin text-indigo-400" />
            </div>
          ) : conversations.length === 0 ? (
            <p className="px-2 py-5 text-center text-xs text-slate-500 max-md:hidden">
              No AI conversations yet.
            </p>
          ) : (
            <div className="space-y-1">
              {conversations.map((conversation) => {
                const active =
                  activeConversationId === conversation.id;

                return (
                  <div
                    key={conversation.id}
                    className={`group flex items-center gap-1 rounded-xl ${
                      active
                        ? "bg-indigo-600/20"
                        : "hover:bg-slate-800"
                    }`}
                  >
                    <button
                      onClick={() =>
                        handleSelectConversation(conversation.id)
                      }
                      title={conversation.title || "New conversation"}
                      className="flex min-w-0 flex-1 items-center gap-2 p-3 text-left"
                    >
                      <MessageSquare
                        size={17}
                        className={`shrink-0 ${
                          active
                            ? "text-indigo-400"
                            : "text-slate-500"
                        }`}
                      />

                      <span className="truncate text-xs text-slate-300 max-md:hidden">
                        {conversation.title || "New conversation"}
                      </span>
                    </button>

                    <button
                      onClick={() =>
                        handleDeleteConversation(conversation.id)
                      }
                      disabled={deletingId === conversation.id}
                      title="Delete conversation"
                      className="mr-2 rounded-lg p-2 text-slate-500 opacity-0 hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100 disabled:opacity-50 max-md:hidden"
                    >
                      {deletingId === conversation.id ? (
                        <LoaderCircle
                          size={15}
                          className="animate-spin"
                        />
                      ) : (
                        <Trash2 size={15} />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* AI Chat Window */}
      <div className="flex min-w-0 flex-1 flex-col">

        {/* Header */}
        <header className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400">
            <Sparkles size={21} />
          </div>

          <div className="min-w-0">
            <h2 className="truncate font-semibold">
              {activeConversation?.title || "AI Assistant"}
            </h2>
            <p className="text-xs text-slate-400">
              Ask questions and get intelligent answers
            </p>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5">
          {loadingMessages ? (
            <div className="flex h-full items-center justify-center">
              <LoaderCircle
                size={30}
                className="animate-spin text-indigo-400"
              />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600/20 text-indigo-400">
                <Bot size={34} />
              </div>

              <h3 className="text-xl font-bold">
                How can I help you today?
              </h3>

              <p className="mt-2 max-w-md text-sm text-slate-400">
                Ask me about programming, technology, learning,
                or anything you&apos;d like to understand.
              </p>
            </div>
          ) : (
            <div className="mx-auto max-w-4xl space-y-6">
              {messages.map((message) => {
                const isUser = message.role === "user";

                return (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${
                      isUser ? "flex-row-reverse" : ""
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        isUser
                          ? "bg-slate-700"
                          : "bg-indigo-600"
                      }`}
                    >
                      {isUser ? (
                        <User size={18} />
                      ) : (
                        <Bot size={19} />
                      )}
                    </div>

                    <div
                      className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-3 ${
                        isUser
                          ? "bg-indigo-600 text-white"
                          : "border border-slate-800 bg-slate-900 text-slate-200"
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap break-words text-sm leading-7">
                          {message.content}
                        </p>
                      ) : (
                        <MarkdownContent content={message.content} />
                      )}

                      <p className="mt-3 text-right text-[10px] opacity-50">
                        {new Date(message.created_at).toLocaleTimeString(
                          [],
                          {
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}

              {sending && (
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600">
                    <Bot size={19} />
                  </div>

                  <div className="flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3">
                    <LoaderCircle
                      size={17}
                      className="animate-spin text-indigo-400"
                    />
                    <span className="text-xs text-slate-400">
                      AI is thinking...
                    </span>
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mx-5 mb-3 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Message Input */}
        <div className="border-t border-slate-800 p-4">
          <div className="mx-auto flex max-w-4xl items-end gap-3 rounded-2xl border border-slate-700 bg-slate-900 p-2 focus-within:border-indigo-500">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sending}
              rows={1}
              maxLength={10000}
              placeholder="Message AI Assistant..."
              className="max-h-40 min-h-11 flex-1 resize-y bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 disabled:opacity-50"
            />

            <button
              onClick={() => void handleSendMessage()}
              disabled={!input.trim() || sending}
              title="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {sending ? (
                <LoaderCircle size={19} className="animate-spin" />
              ) : (
                <Send size={19} />
              )}
            </button>
          </div>

          <p className="mt-2 text-center text-[10px] text-slate-500">
            Enter to send · Shift + Enter for a new line
          </p>
        </div>
      </div>
    </section>
  );
}