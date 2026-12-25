
"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Users,
  LoaderCircle,
  AlertCircle,
  Pencil,
  Check,
  X,
  Search,
  UserPlus,
  UserMinus,
  Trash2,
} from "lucide-react";

import type { User } from "../../types/auth";
import type { GroupDetails as GroupDetailsType } from "../../types/chat";

import {
  getGroupDetails,
  updateGroupName,
  addGroupParticipant,
  removeGroupParticipant,
  deleteGroup,
} from "../../lib/chat";

import { getAllUsers, searchUsers } from "../../lib/users";

interface GroupDetailsProps {
  token: string;
  chatId: number;
  currentUserId: number;
  onClose: () => void;
  onGroupDeleted: () => Promise<void>;
}

export default function GroupDetails({
  token,
  chatId,
  currentUserId,
  onClose,
  onGroupDeleted,
}: GroupDetailsProps) {
  const [group, setGroup] = useState<GroupDetailsType | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Rename state
  const [editing, setEditing] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);

  // Add members state
  const [showAddMembers, setShowAddMembers] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [addingUserId, setAddingUserId] = useState<number | null>(null);

  // Remove members state
  const [removingUserId, setRemovingUserId] = useState<number | null>(null);

  // Delete group state
  const [deleting, setDeleting] = useState(false);

  const isCreator = group?.created_by_id === currentUserId;

  const loadGroupDetails = async () => {
    const result = await getGroupDetails(token, chatId);
    setGroup(result);
    setNewName(result.name || "");
  };

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError("");

        const result = await getGroupDetails(token, chatId);

        if (!cancelled) {
          setGroup(result);
          setNewName(result.name || "");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load group details."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [token, chatId]);

  // Search users who are not already group members
  useEffect(() => {
    if (!showAddMembers || !isCreator) return;

    let cancelled = false;

    async function loadUsers() {
      try {
        setLoadingUsers(true);
        setError("");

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
          setLoadingUsers(false);
        }
      }
    }

    const timeout = setTimeout(
      loadUsers,
      query.trim() ? 400 : 0
    );

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [token, query, showAddMembers, isCreator]);

  const handleRename = async () => {
    if (!newName.trim()) {
      setError("Group name cannot be empty.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await updateGroupName(token, chatId, newName.trim());

      setGroup((previous) =>
        previous
          ? { ...previous, name: newName.trim() }
          : previous
      );

      setEditing(false);
      setSuccess("Group name updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not update group name."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async (user: User) => {
    try {
      setAddingUserId(user.id);
      setError("");
      setSuccess("");

      await addGroupParticipant(token, chatId, user.id);
      await loadGroupDetails();

      setSuccess(`${user.username} added to the group.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not add member."
      );
    } finally {
      setAddingUserId(null);
    }
  };

  const handleRemoveMember = async (
    userId: number,
    username: string
  ) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove ${username} from this group?`
    );

    if (!confirmed) return;

    try {
      setRemovingUserId(userId);
      setError("");
      setSuccess("");

      await removeGroupParticipant(token, chatId, userId);
      await loadGroupDetails();

      setSuccess(`${username} removed from the group.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not remove member."
      );
    } finally {
      setRemovingUserId(null);
    }
  };

  const handleDeleteGroup = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this group? This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");

      await deleteGroup(token, chatId);
      await onGroupDeleted();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not delete group."
      );
      setDeleting(false);
    }
  };

  const existingMemberIds = new Set(
    group?.members.map((member) => member.id) || []
  );

  const availableUsers = users.filter(
    (user) =>
      user.id !== currentUserId &&
      !existingMemberIds.has(user.id)
  );

  if (loading) {
    return (
      <section className="flex h-full items-center justify-center bg-slate-950 text-white">
        <LoaderCircle className="animate-spin text-indigo-400" size={32} />
      </section>
    );
  }

  if (!group) {
    return (
      <section className="flex h-full flex-col items-center justify-center gap-4 bg-slate-950 p-5 text-white">
        <AlertCircle size={32} className="text-red-400" />
        <p>{error || "Group not found."}</p>
        <button onClick={onClose} className="text-indigo-400">
          Go Back
        </button>
      </section>
    );
  }

  return (
    <section className="flex h-full flex-col bg-slate-950 text-white">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-800 p-5">
        <button
          onClick={onClose}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <ArrowLeft size={20} />
        </button>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400">
          <Users size={22} />
        </div>

        <div>
          <h2 className="font-bold">Group Details</h2>
          <p className="text-xs text-slate-400">
            {group.members.length} members
          </p>
        </div>
      </div>

      <div className="space-y-6 overflow-y-auto p-5">
        {/* Group Information */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="mb-2 text-xs text-slate-400">Group Name</p>

              {editing ? (
                <input
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  maxLength={100}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              ) : (
                <h3 className="break-words text-lg font-bold">
                  {group.name || "Unnamed Group"}
                </h3>
              )}
            </div>

            {isCreator && (
              editing ? (
                <div className="flex gap-1">
                  <button
                    onClick={handleRename}
                    disabled={saving}
                    className="rounded-lg p-2 text-green-400 hover:bg-slate-800 disabled:opacity-50"
                    title="Save"
                  >
                    {saving ? (
                      <LoaderCircle size={18} className="animate-spin" />
                    ) : (
                      <Check size={18} />
                    )}
                  </button>

                  <button
                    onClick={() => {
                      setEditing(false);
                      setNewName(group.name || "");
                    }}
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-800"
                    title="Cancel"
                  >
                    <X size={18} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setEditing(true);
                    setSuccess("");
                    setError("");
                  }}
                  className="flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-xs text-indigo-400 hover:bg-slate-700"
                >
                  <Pencil size={14} />
                  Rename
                </button>
              )
            )}
          </div>

          <div className="mt-4 border-t border-slate-800 pt-4">
            <p className="text-xs text-slate-400">Total Members</p>
            <p className="mt-1 font-semibold">
              {group.members.length}
            </p>
          </div>
        </div>

        {/* Feedback */}
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
            <AlertCircle size={18} className="shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <p className="rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400">
            {success}
          </p>
        )}

        {/* Members */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold">Members</h3>

            {isCreator && (
              <button
                onClick={() => {
                  setShowAddMembers((previous) => !previous);
                  setError("");
                  setSuccess("");
                }}
                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium hover:bg-indigo-500"
              >
                {showAddMembers ? (
                  <X size={15} />
                ) : (
                  <UserPlus size={15} />
                )}
                {showAddMembers ? "Close" : "Add Members"}
              </button>
            )}
          </div>

          {/* Add Members Panel */}
          {showAddMembers && isCreator && (
            <div className="mb-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <div className="relative mb-3">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search users..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              {loadingUsers ? (
                <div className="flex justify-center py-5">
                  <LoaderCircle
                    size={22}
                    className="animate-spin text-indigo-400"
                  />
                </div>
              ) : availableUsers.length === 0 ? (
                <p className="py-4 text-center text-sm text-slate-500">
                  No available users found.
                </p>
              ) : (
                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {availableUsers.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center gap-3 rounded-xl border border-slate-800 p-3"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 font-bold">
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

                      <button
                        onClick={() => handleAddMember(user)}
                        disabled={addingUserId !== null}
                        className="rounded-lg bg-indigo-600 px-3 py-2 text-xs hover:bg-indigo-500 disabled:opacity-50"
                      >
                        {addingUserId === user.id ? (
                          <LoaderCircle
                            size={15}
                            className="animate-spin"
                          />
                        ) : (
                          "Add"
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Existing Members */}
          <div className="space-y-2">
            {group.members.map((member) => {
              const isCurrentUser = member.id === currentUserId;
              const isMemberCreator =
                member.id === group.created_by_id;

              return (
                <div
                  key={member.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600/20 font-bold text-indigo-400">
                    {member.username.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium">
                        {member.username}
                        {isCurrentUser && " (You)"}
                      </p>

                      {isMemberCreator && (
                        <span className="rounded-full bg-indigo-500/10 px-2 py-1 text-[10px] text-indigo-400">
                          Creator
                        </span>
                      )}
                    </div>

                    <p className="truncate text-xs text-slate-500">
                      {member.email}
                    </p>

                    <div className="mt-1 flex items-center gap-1.5">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          member.is_online
                            ? "bg-green-400"
                            : "bg-slate-500"
                        }`}
                      />
                      <span className="text-xs text-slate-400">
                        {member.is_online ? "Online" : "Offline"}
                      </span>
                    </div>
                  </div>

                  {isCreator && !isCurrentUser && (
                    <button
                      onClick={() =>
                        handleRemoveMember(
                          member.id,
                          member.username
                        )
                      }
                      disabled={removingUserId !== null}
                      title="Remove member"
                      className="rounded-lg p-2 text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                    >
                      {removingUserId === member.id ? (
                        <LoaderCircle
                          size={17}
                          className="animate-spin"
                        />
                      ) : (
                        <UserMinus size={17} />
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Delete Group */}
        {isCreator && (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-4">
            <h3 className="font-semibold text-red-400">
              Danger Zone
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Permanently delete this group and its associated
              conversations.
            </p>

            <button
              onClick={handleDeleteGroup}
              disabled={deleting}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3 text-sm font-semibold hover:bg-red-500 disabled:opacity-50"
            >
              {deleting ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Trash2 size={18} />
              )}
              Delete Group
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
