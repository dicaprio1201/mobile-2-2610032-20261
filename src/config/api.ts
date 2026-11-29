const configuredApiOrigin = process.env.EXPO_PUBLIC_API_URL?.trim();

const rawOrigin =
  configuredApiOrigin || "https://2610032-dirghacaprio.up.railway.app/api";

const normalizedOrigin = /^https?:\/\//i.test(rawOrigin)
  ? rawOrigin
  : `https://${rawOrigin}`;

export const API_ORIGIN = normalizedOrigin
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

export const API_BASE_URL = `${API_ORIGIN}/api`;

export const API_ENDPOINTS = {
  LOGIN: `${API_BASE_URL}/login`,
  REGISTER: `${API_BASE_URL}/register`,
  PROFILE: `${API_BASE_URL}/profile`,
  UPDATE_PROFILE: `${API_BASE_URL}/profile`,
  UPDATE_PASSWORD: `${API_BASE_URL}/profile/password`,
  UPDATE_PHOTO: `${API_BASE_URL}/profile/photo`,
  LOGOUT: `${API_BASE_URL}/logout`,
};

export function getStorageImageUrl(path?: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return `${API_ORIGIN}/storage/${path.replace(/^\/+/, "")}`;
}