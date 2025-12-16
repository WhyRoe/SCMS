import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "../api";

const AuthContext = createContext(undefined);

const STORAGE_KEY = "scms-auth";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return "";
    try {
      const parsed = JSON.parse(saved);
      return parsed.token || "";
    } catch {
      return "";
    }
  });

  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    try {
      const parsed = JSON.parse(saved);
      return parsed.user || null;
    } catch {
      return null;
    }
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const payload = JSON.stringify({ token, user });
    localStorage.setItem(STORAGE_KEY, payload);
  }, [token, user]);

  const login = async (email, password) => {
    setError("");
    setIsSubmitting(true);
    try {
      const { token: newToken, user: nextUser } = await api.login({ email, password });
      setToken(newToken);
      setUser(nextUser);
      return { token: newToken, user: nextUser };
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const register = async (name, email, password, role = "student") => {
    setError("");
    setIsSubmitting(true);
    try {
      await api.register({ name, email, password, role });
      // Reuse login to obtain token for the new user.
      return await login(email, password);
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const logout = () => {
    setToken("");
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isSubmitting,
      error,
      login,
      register,
      logout,
    }),
    [token, user, isSubmitting, error]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
