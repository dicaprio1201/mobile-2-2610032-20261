import Constants from "expo-constants";

const configuredApiOrigin = process.env.EXPO_PUBLIC_API_URL?.trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");
const developmentHost = Constants.expoConfig?.hostUri?.split(":")[0];

export const API_ORIGIN =
  configuredApiOrigin ||
  (developmentHost ? `http://${developmentHost}:8000` : "http://127.0.0.1:8000");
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
