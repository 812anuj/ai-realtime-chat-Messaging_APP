"use client";

import { useEffect, useState } from "react";
import { Users, Search, LoaderCircle, X } from "lucide-react";

import type { User } from "../../types/auth";
import { getAllUsers, searchUsers } from "../../lib/users";
import { createGroupChat } from "../../lib/chat";

interface CreateGroupProps {
  token: string;
  onGroupCreated: () => Promise<void>;
  onCancel: () => void;
}

export default function CreateGroup({
  token,
  onGroupCreated,
  onCancel,
}: CreateGroupProps) {
  const [groupName, setGroupName] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      try {
        setLoading(true);

        const result = query.trim().length >= 3
          ? await searchUsers(token, query.trim())
          : await getAllUsers(token, 0, 100);

        if (!cancelled) {
          setUsers(result);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load users.");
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

  const toggleUser = (user: User) => {
    setSelectedUsers((previous) =>
      previous.some((item) => item.id === user.id)
        ? previous.filter((item) => item.id !== user.id)
        : [...previous, user]
    );
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      setError("Please enter a group name.");
      return;
    }

    if (selectedUsers.length < 2) {
      setError("Please select at least two members.");
      return;
    }

    try {
      setCreating(true);
      setError("");

      await createGroupChat(
        token,
        groupName.trim(),
        selectedUsers.map((user) => user.id)
      );

      await onGroupCreated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create group."
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="flex h-full flex-col bg-slate-950 text-white">
      <div className="flex items-center justify-between border-b border-slate-800 p-5">
        <div className="flex items-center gap-3">
          <Users size={24} className="text-indigo-400" />
          <div>
            <h2 className="text-lg font-bold">Create Group</h2>
            <p className="text-xs text-slate-400">
              Start a conversation with multiple people
            </p>
          </div>
        </div>

        <button
          onClick={onCancel}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X size={20} />
        </button>
      </div>

      <div className="space-y-5 overflow-y-auto p-5">
        <div>
          <label className="mb-2 block text-sm font-medium">
            Group Name
          </label>

          <input
            value={groupName}
            onChange={(event) => setGroupName(event.target.value)}
            maxLength={100}
            placeholder="Enter group name..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Select Members ({selectedUsers.length}/2 minimum)
          </label>

          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search users..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        {selectedUsers.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {selectedUsers.map((user) => (
              <button
                key={user.id}
                onClick={() => toggleUser(user)}
                className="rounded-full bg-indigo-600/20 px-3 py-2 text-xs text-indigo-300"
              >
                {user.full_name || user.username} ×
              </button>
            ))}
          </div>
        )}

        <div className="space-y-2">
          {loading ? (
            <div className="flex justify-center py-6">
              <LoaderCircle className="animate-spin text-indigo-400" />
            </div>
          ) : (
            users.map((user) => {
              const selected = selectedUsers.some(
                (item) => item.id === user.id
              );

              return (
                <button
                  key={user.id}
                  onClick={() => toggleUser(user)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left ${
                    selected
                      ? "border-indigo-500 bg-indigo-500/10"
                      : "border-slate-800 bg-slate-900"
                  }`}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 font-bold">
                    {user.username.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {user.full_name || user.username}
                    </p>
                    <p className="truncate text-xs text-slate-400">
                      @{user.username}
                    </p>
                  </div>

                  <span className="text-xs text-indigo-400">
                    {selected ? "Selected" : "Select"}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {error && (
          <p className="text-sm text-red-400">{error}</p>
        )}

        <button
          onClick={handleCreateGroup}
          disabled={creating}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 font-semibold hover:bg-indigo-500 disabled:opacity-50"
        >
          {creating && (
            <LoaderCircle size={18} className="animate-spin" />
          )}
          Create Group
        </button>
      </div>
    </section>
  );
}