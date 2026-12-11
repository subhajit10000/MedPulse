export const API = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"
).replace(/\/$/, "");

const TOKEN_KEY = "medpulseToken";
const USER_KEY = "medpulseUser";
const safe = (fn, fallback = null) => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

export const getToken = () => safe(() => localStorage.getItem(TOKEN_KEY));
export const getStoredUser = () =>
  safe(() => JSON.parse(localStorage.getItem(USER_KEY) || "null"));
export const saveSession = (user, token) =>
  safe(() => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  });
export const clearSession = () =>
  safe(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  });

let refreshing = null;
const refreshSession = () => {
  if (!refreshing) {
    refreshing = fetch(API + "/auth/refresh", {
      method: "POST",
      credentials: "include",
    })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.data?.accessToken) throw new Error("expired");
        saveSession(d.data.user, d.data.accessToken);
        return d.data.accessToken;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
};

class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export async function api(path, { method = "GET", body, retry = true } = {}) {
  const isForm = body instanceof FormData;
  const headers = {};
  if (getToken()) headers.Authorization = "Bearer " + getToken();
  if (body && !isForm) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(API + path, {
      method,
      headers,
      credentials: "include",
      cache: "no-store",
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError(
      "Can't reach the server. Check your connection and try again.",
      0,
    );
  }
  if (
    res.status === 401 &&
    retry &&
    getToken() &&
    !path.startsWith("/auth/login") &&
    !path.startsWith("/auth/refresh")
  ) {
    try {
      await refreshSession();
      return api(path, { method, body, retry: false });
    } catch {
      clearSession();
      window.dispatchEvent(new Event("medpulse:signed-out"));
      throw new ApiError(
        "Your session expired. Sign in again to continue.",
        401,
      );
    }
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = Array.isArray(data.errors) && data.errors[0]?.message;
    throw new ApiError(
      detail || data.message || "Something went wrong. Try again.",
      res.status,
      data.errors,
    );
  }
  return data.data;
}
