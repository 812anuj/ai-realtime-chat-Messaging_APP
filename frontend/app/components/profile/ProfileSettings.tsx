
"use client";

import { useRef, useState } from "react";
import {
  X,
  Camera,
  Trash2,
  Save,
  LoaderCircle,
  User as UserIcon,
} from "lucide-react";

import type { User } from "../../types/auth";
import {
  updateMyProfile,
  uploadMyAvatar,
  deleteMyAvatar,
} from "../../lib/profile";

import { API_URL } from "../../lib/api";

interface ProfileSettingsProps {
  user: User;
  token: string;
  onClose: () => void;
  onUpdated: (updatedUser: User) => void;
}

export default function ProfileSettings({
  user,
  token,
  onClose,
  onUpdated,
}: ProfileSettingsProps) {
  const [fullName, setFullName] = useState(user.full_name || "");
  const [bio, setBio] = useState(user.bio || "");
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const getAvatarUrl = (url: string | null) => {
    if (!url) return null;

    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }

    return `${API_URL}${url}`;
  };

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const updatedUser = await updateMyProfile(token, {
        full_name: fullName.trim() || null,
        bio: bio.trim() || null,
      });

      const finalUser = {
        ...user,
        ...updatedUser,
        avatar_url: avatarUrl,
      };

      onUpdated(finalUser);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setPreviewUrl(localPreview);

    try {
      setUploading(true);

      const uploadedUrl = await uploadMyAvatar(token, file);

      setAvatarUrl(uploadedUrl);

      onUpdated({
        ...user,
        full_name: fullName.trim() || null,
        bio: bio.trim() || null,
        avatar_url: uploadedUrl,
      });

      setSuccess("Profile picture uploaded successfully.");
      setPreviewUrl(null);
      URL.revokeObjectURL(localPreview);
    } catch (err) {
      setPreviewUrl(null);
      URL.revokeObjectURL(localPreview);

      setError(
        err instanceof Error ? err.message : "Unable to upload avatar."
      );
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDeleteAvatar = async () => {
    try {
      setDeleting(true);
      setError("");
      setSuccess("");

      await deleteMyAvatar(token);

      setAvatarUrl(null);

      onUpdated({
        ...user,
        full_name: fullName.trim() || null,
        bio: bio.trim() || null,
        avatar_url: null,
      });

      setSuccess("Profile picture deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete avatar."
      );
    } finally {
      setDeleting(false);
    }
  };

  const displayedAvatar =
    previewUrl || getAvatarUrl(avatarUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Profile Settings
            </h2>
            <p className="text-sm text-slate-400">
              Manage your personal information.
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Close profile settings"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-6">

          {/* Avatar */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              {displayedAvatar ? (
                <img
                  src={displayedAvatar}
                  alt="Profile avatar"
                  className="h-24 w-24 rounded-full border-2 border-slate-700 object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-slate-700 bg-slate-800 text-indigo-400">
                  <UserIcon size={40} />
                </div>
              )}

              {uploading && (
                <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/60">
                  <LoaderCircle className="animate-spin text-white" size={26} />
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || deleting}
                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
              >
                <Camera size={16} />
                Change Photo
              </button>

              {avatarUrl && (
                <button
                  onClick={handleDeleteAvatar}
                  disabled={uploading || deleting}
                  className="flex items-center gap-2 rounded-lg border border-red-500/30 px-4 py-2 text-sm font-medium text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
                >
                  {deleting ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                  Remove
                </button>
              )}
            </div>

            <p className="text-xs text-slate-500">
              JPG, PNG or WEBP. Maximum size: 5 MB.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>

          {/* Full Name */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Full Name
            </label>

            <input
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              maxLength={100}
              placeholder="Enter your full name"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-indigo-500"
            />
          </div>

          {/* Username */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Username
            </label>

            <input
              type="text"
              value={user.username}
              disabled
              className="w-full cursor-not-allowed rounded-lg border border-slate-800 bg-slate-800/50 px-4 py-3 text-sm text-slate-500"
            />
          </div>

          {/* Email */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Email
            </label>

            <input
              type="email"
              value={user.email}
              disabled
              className="w-full cursor-not-allowed rounded-lg border border-slate-800 bg-slate-800/50 px-4 py-3 text-sm text-slate-500"
            />
          </div>

          {/* Bio */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Bio
            </label>

            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              maxLength={250}
              rows={3}
              placeholder="Tell people something about yourself..."
              className="w-full resize-none rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-indigo-500"
            />

            <p className="mt-1 text-right text-xs text-slate-500">
              {bio.length}/250
            </p>
          </div>

          {/* Messages */}
          {error && (
            <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-400">
              {error}
            </p>
          )}

          {success && (
            <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">
              {success}
            </p>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 border-t border-slate-800 pt-5">
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
            >
              Close
            </button>

            <button
              onClick={handleSaveProfile}
              disabled={saving || uploading || deleting}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
