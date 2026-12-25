import { apiRequest } from "./api";
import type { User } from "../types/auth";

// Get all users
export async function getAllUsers(
  token: string,
  skip: number = 0,
  limit: number = 20
): Promise<User[]> {
  return apiRequest<User[]>(
    `/users/?skip=${skip}&limit=${limit}`,
    { token }
  );
}

// Search users
export async function searchUsers(
  token: string,
  query: string
): Promise<User[]> {
  return apiRequest<User[]>(
    `/users/search?q=${encodeURIComponent(query)}`,
    { token }
  );
}
