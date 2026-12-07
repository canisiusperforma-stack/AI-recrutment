/** Client API centralisé : URL de base, erreurs typées, retry après rafraîchissement du token. */

import { ApiError, type ApiErrorPayload } from "@/lib/api-error";
import { API_BASE_URL } from "@/lib/env";

export interface RequestOptions extends Omit<RequestInit, "body"> {
  params?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  retryOnUnauthorized?: boolean;
}

type RefreshHandler = () => Promise<boolean>;
let refreshHandler: RefreshHandler | null = null;

/** Injecté par le module auth (étape 2 du roadmap) pour éviter un couplage circulaire. */
export function setRefreshHandler(handler: RefreshHandler | null): void {
  refreshHandler = handler;
}

function buildUrl(path: string, params?: RequestOptions["params"]): string {
  const url = new URL(path.replace(/^\//, ""), `${API_BASE_URL}/`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const data = (await response.json()) as { error?: ApiErrorPayload };
    if (data.error) {
      return new ApiError(response.status, data.error);
    }
  } catch {
    // Réponse non-JSON : on construit une erreur générique.
  }
  return new ApiError(response.status, {
    code: `http_${response.status}`,
    message: response.statusText || "Requête échouée",
  });
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    params,
    body,
    retryOnUnauthorized = true,
    headers,
    ...rest
  } = options;

  const isFormData = body instanceof FormData;
  const response = await fetch(buildUrl(path, params), {
    ...rest,
    credentials: "include",
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    body:
      body === undefined
        ? undefined
        : isFormData
          ? body
          : JSON.stringify(body),
  });

  if (response.status === 401 && retryOnUnauthorized && refreshHandler) {
    const refreshed = await refreshHandler();
    if (refreshed) {
      return request<T>(path, { ...options, retryOnUnauthorized: false });
    }
  }

  if (!response.ok) {
    throw await toApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "POST", body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "DELETE" }),
};
