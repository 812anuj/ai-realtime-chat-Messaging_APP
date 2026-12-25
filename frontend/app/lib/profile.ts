import { API_URL, apiRequest } from "./api";
import type { User } from "../types/auth";

interface ProfileUpdateResponse {
  message: string;
  profile: User;
}

interface AvatarResponse {
  message: string;
  avatar_url: string | null;
}

// Update full name and bio
export async function updateMyProfile(
  token: string,
  data: {
    full_name?: string | null;
    bio?: string | null;
  }
): Promise<User> {
  const response = await apiRequest<ProfileUpdateResponse>(
    "/users/profile",
    {
      method: "PATCH",
      token,
      body: data,
    }
  );

  return response.profile;
}

// Upload profile avatar
export async function uploadMyAvatar(
  token: string,
  file: File
): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_URL}/users/profile/avatar`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.detail || `Upload failed: ${response.status}`
    );
  }

  const result: AvatarResponse = await response.json();

  if (!result.avatar_url) {
    throw new Error("Avatar URL was not returned by the server");
  }

  return result.avatar_url;
}

// Delete profile avatar
export async function deleteMyAvatar(
  token: string
): Promise<void> {
  await apiRequest<AvatarResponse>("/users/profile/avatar", {
    method: "DELETE",
    token,
  });
}
