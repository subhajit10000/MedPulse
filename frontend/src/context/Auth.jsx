import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  api,
  clearSession,
  getStoredUser,
  getToken,
  saveSession,
} from "../lib/api";

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser());
  const [ready, setReady] = useState(!getToken());

  // Confirm the stored session is still valid, and refresh the user record.
  useEffect(() => {
    if (!getToken()) return;
    api("/users/profile")
      .then((u) => {
        setUser(u);
        saveSession(u);
      })
      .catch(() => {
        clearSession();
        setUser(null);
      })
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const out = () => setUser(null);
    window.addEventListener("medpulse:signed-out", out);
    return () => window.removeEventListener("medpulse:signed-out", out);
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await api("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    saveSession(res.user, res.accessToken);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      /* already signed out */
    }
    clearSession();
    setUser(null);
  }, []);

  const updateUser = useCallback((u) => {
    setUser(u);
    saveSession(u);
  }, []);

  const value = useMemo(
    () => ({ user, ready, login, logout, updateUser }),
    [user, ready, login, logout, updateUser],
  );
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
