"use client";

import { useEffect, useState } from "react";
import { Search, UserPlus, Users, LoaderCircle } from "lucide-react";

import type { User } from "../../types/auth";
import { getAllUsers, searchUsers } from "../../lib/users";
import { API_URL } from "../../lib/api";

interface UserListProps {
  token: string;
  onStartChat: (user: User) => Promise<void>;
}

export default function UserList({
  token,
  onStartChat,
}: UserListProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [startingChatId, setStartingChatId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      try {
        setLoading(true);
        setError("");

        const result = query.trim().length >= 3
          ? await searchUsers(token, query.trim())
          : await getAllUsers(token);

        if (!cancelled) {
          setUsers(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load users");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    const timeout = setTimeout(loadUsers, query.trim() ? 400 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [token, query]);

  const handleStartChat = async (user: User) => {
    try {
      setStartingChatId(user.id);
      setError("");
      await onStartChat(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start chat");
    } finally {
      setStartingChatId(null);
    }
  };

  return (
    <section className="flex h-full flex-col bg-slate-950 text-white">
      <div className="border-b border-slate-800 p-5">
        <div className="mb-4 flex items-center gap-3">
          <Users className="text-indigo-400" size={24} />
          <div>
            <h2 className="text-lg font-bold">Find People</h2>
            <p className="text-xs text-slate-400">
              Discover and connect with users
            </p>
          </div>
        </div>

        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search username or email..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {loading ? (
          <div className="flex justify-center py-12">
            <LoaderCircle className="animate-spin text-indigo-400" />
          </div>
        ) : error ? (
          <p className="py-8 text-center text-sm text-red-400">{error}</p>
        ) : users.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            No users found.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {users.map((user) => (
              <div
                key={user.id}
                className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4"
              >
                {user.avatar_url ? (
                  <img
                    src={
                      user.avatar_url.startsWith("http")
                        ? user.avatar_url
                        : `${API_URL}${user.avatar_url}`
                    }
                    alt={user.username}
                    className="h-11 w-11 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-bold">
                    {user.username.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {user.full_name || user.username}
                  </p>

                  <p className="truncate text-xs text-slate-400">
                    @{user.username}
                  </p>

                  {user.bio && (
                    <p className="mt-2 line-clamp-2 text-xs text-slate-300">
                      {user.bio}
                    </p>
                  )}

                  <div className="mt-2 flex items-center gap-1.5">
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

                <button
                  onClick={() => handleStartChat(user)}
                  disabled={startingChatId !== null}
                  title="Start private chat"
                  className="rounded-lg bg-indigo-600 p-2 text-white transition hover:bg-indigo-500 disabled:opacity-50"
                >
                  {startingChatId === user.id ? (
                    <LoaderCircle size={18} className="animate-spin" />
                  ) : (
                    <UserPlus size={18} />
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
