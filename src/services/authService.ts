import { API_ENDPOINTS } from "@/config/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const AUTH_TOKEN_KEY = "@dirghacaprio_token";
const AUTH_USER_KEY = "@dirghacaprio_user";

export interface UserData {
  id: number;
  name: string;
  email: string;
  no_hp: string | null;
  foto: string | null;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token: string;
  user: UserData;
}

export interface AuthSession {
  token: string;
  user: UserData;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  no_hp: string;
  password: string;
  password_confirmation: string;
}

export interface UpdateProfilePayload {
  name: string;
  email: string;
  no_hp: string;
}

export interface UpdatePasswordPayload {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export interface ProfileResponse {
  success: boolean;
  message?: string;
  user: UserData;
  foto_url?: string;
}

export interface BasicMessageResponse {
  success: boolean;
  message: string;
}

export interface PhotoUploadAsset {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  file?: Blob | null;
}

async function handleApiResponse<T>(response: Response): Promise<T> {
  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const errorData = data as
      | { errors?: Record<string, string[]>; message?: string }
      | null;

    if (response.status >= 500) {
      throw new Error(
        `Server API bermasalah (HTTP ${response.status}). Periksa log deployment, koneksi database, dan migrasi tabel di hosting.`,
      );
    }

    const errors = errorData?.errors;

    if (errors) {
      const firstMessage = Object.values(errors)[0]?.[0];
      if (firstMessage) {
        throw new Error(firstMessage);
      }
    }

    throw new Error(
      errorData?.message ||
        `Permintaan gagal dengan status HTTP ${response.status}.`,
    );
  }

  return data as T;
}

export async function loginApi(
  payload: LoginPayload,
): Promise<AuthResponse> {
  try {
    const response = await fetch(API_ENDPOINTS.LOGIN, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    return await handleApiResponse<AuthResponse>(response);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Tidak dapat terhubung ke server Laravel. Pastikan server berjalan dengan --host=0.0.0.0 dan alamat API_BASE_URL benar.",
      );
    }
    throw error;
  }
}

export async function registerApi(
  payload: RegisterPayload,
): Promise<AuthResponse> {
  try {
    const response = await fetch(API_ENDPOINTS.REGISTER, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    return await handleApiResponse<AuthResponse>(response);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Tidak dapat terhubung ke server Laravel. Periksa koneksi Wi-Fi dan alamat API_BASE_URL.",
      );
    }
    throw error;
  }
}

export async function logoutApi(token: string): Promise<void> {
  const response = await fetch(API_ENDPOINTS.LOGOUT, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  await handleApiResponse<{ success: boolean; message: string }>(response);
}

export async function saveAuthSession(
  user: UserData,
  token: string,
): Promise<void> {
  await AsyncStorage.multiSet([
    [AUTH_TOKEN_KEY, token],
    [AUTH_USER_KEY, JSON.stringify(user)],
  ]);
}

export async function getAuthSession(): Promise<AuthSession | null> {
  const values = await AsyncStorage.multiGet([AUTH_TOKEN_KEY, AUTH_USER_KEY]);
  const token = values[0]?.[1];
  const userJson = values[1]?.[1];

  if (!token || !userJson) {
    return null;
  }

  try {
    return { token, user: JSON.parse(userJson) as UserData };
  } catch {
    return null;
  }
}

export async function clearAuthSession(): Promise<void> {
  await AsyncStorage.multiRemove([AUTH_TOKEN_KEY, AUTH_USER_KEY]);
}

export async function fetchProfileApi(token: string): Promise<ProfileResponse> {
  try {
    const response = await fetch(API_ENDPOINTS.PROFILE, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    return await handleApiResponse<ProfileResponse>(response);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Tidak dapat terhubung ke server Laravel. Periksa koneksi Wi-Fi Anda.",
      );
    }
    throw error;
  }
}

export async function updateProfileApi(
  token: string,
  payload: UpdateProfilePayload,
): Promise<ProfileResponse> {
  try {
    const response = await fetch(API_ENDPOINTS.UPDATE_PROFILE, {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return await handleApiResponse<ProfileResponse>(response);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Gagal menghubungi server saat menyimpan profil. Cek koneksi Wi-Fi.",
      );
    }
    throw error;
  }
}

export async function updatePasswordApi(
  token: string,
  payload: UpdatePasswordPayload,
): Promise<BasicMessageResponse> {
  try {
    const response = await fetch(API_ENDPOINTS.UPDATE_PASSWORD, {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return await handleApiResponse<BasicMessageResponse>(response);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Gagal menghubungi server saat mengganti kata sandi. Cek koneksi Wi-Fi.",
      );
    }
    throw error;
  }
}

const WEB_DIRECT_UPLOAD_LIMIT = 1.5 * 1024 * 1024;
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function getNormalizedImageMeta(
  mimeType?: string | null,
  rawFileName?: string | null,
): { mimeType: string; ext: string; fileName: string } {
  const normalizedMime =
    mimeType && ALLOWED_IMAGE_MIME_TYPES.has(mimeType.toLowerCase())
      ? mimeType.toLowerCase()
      : "image/jpeg";
  const ext =
    normalizedMime === "image/png"
      ? "png"
      : normalizedMime === "image/webp"
        ? "webp"
        : "jpg";

  const baseName = rawFileName?.trim()
    ? rawFileName.trim().replace(/\.[^.]+$/, "")
    : `profile_${Date.now()}`;
  const rawExt = rawFileName?.trim().match(/\.([^.]+)$/)?.[1]?.toLowerCase();
  const safeExt =
    rawExt && ["jpg", "jpeg", "png", "webp"].includes(rawExt) ? rawExt : ext;

  return {
    mimeType: normalizedMime,
    ext: safeExt,
    fileName: `${baseName}.${safeExt}`,
  };
}

async function prepareWebPhotoBlob(
  sourceBlob: Blob,
  fallbackMime: string,
): Promise<{ blob: Blob; mimeType: string }> {
  const currentMime = sourceBlob.type?.toLowerCase() || fallbackMime;
  const isAllowedMime = ALLOWED_IMAGE_MIME_TYPES.has(currentMime);

  if (isAllowedMime && sourceBlob.size <= WEB_DIRECT_UPLOAD_LIMIT) {
    return { blob: sourceBlob, mimeType: currentMime };
  }

  if (typeof document === "undefined" || typeof Image === "undefined") {
    return { blob: sourceBlob, mimeType: currentMime };
  }

  const objectUrl = URL.createObjectURL(sourceBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Gagal membaca gambar."));
      element.src = objectUrl;
    });

    const maxSide = 1280;
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) {
      return { blob: sourceBlob, mimeType: currentMime };
    }

    const scale = Math.min(1, maxSide / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { blob: sourceBlob, mimeType: currentMime };
    }

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const exportBlob = (targetMime: string, quality: number) =>
      new Promise<Blob | null>((resolve) =>
        canvas.toBlob((result) => resolve(result), targetMime, quality),
      );

    const converted =
      (await exportBlob("image/webp", 0.85)) ||
      (await exportBlob("image/jpeg", 0.85));

    if (converted && converted.size > 0) {
      return {
        blob: converted,
        mimeType: converted.type || "image/jpeg",
      };
    }
  } catch {
    // Fallback to original blob if browser canvas conversion is unavailable
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  return { blob: sourceBlob, mimeType: currentMime };
}

export async function uploadProfilePhotoApi(
  token: string,
  asset: PhotoUploadAsset,
): Promise<ProfileResponse> {
  try {
    const formData = new FormData();

    if (Platform.OS === "web") {
      let sourceBlob: Blob;
      if (asset.file instanceof Blob) {
        sourceBlob = asset.file;
      } else {
        const blobResponse = await fetch(asset.uri);
        if (!blobResponse.ok) {
          throw new Error("Foto yang dipilih tidak dapat dibaca.");
        }
        sourceBlob = await blobResponse.blob();
      }

      const initialMeta = getNormalizedImageMeta(
        asset.mimeType || sourceBlob.type,
        asset.fileName,
      );
      const prepared = await prepareWebPhotoBlob(
        sourceBlob,
        initialMeta.mimeType,
      );
      const finalMeta = getNormalizedImageMeta(
        prepared.mimeType,
        asset.fileName,
      );
      const uploadFile =
        typeof File !== "undefined"
          ? new File([prepared.blob], finalMeta.fileName, {
              type: finalMeta.mimeType,
            })
          : prepared.blob;
      formData.append("foto", uploadFile, finalMeta.fileName);
    } else {
      const meta = getNormalizedImageMeta(asset.mimeType, asset.fileName);
      formData.append("foto", {
        uri: asset.uri,
        name: meta.fileName,
        type: meta.mimeType,
      } as unknown as Blob);
    }

    const response = await fetch(API_ENDPOINTS.UPDATE_PHOTO, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
    const data = await handleApiResponse<ProfileResponse>(response);
    if (!data?.user) {
      throw new Error("Respons server tidak memuat data pengguna terbaru.");
    }
    return data;
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Gagal mengunggah foto ke server. Pastikan server menyala (--host=0.0.0.0).",
      );
    }
    throw error;
  }
}

export async function updateStoredUser(user: UserData): Promise<void> {
  await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}
