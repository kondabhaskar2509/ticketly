import { useState, useEffect, useCallback } from "react";
import { AuthContext } from "./auth-context";
import { getSupabaseClient } from "../lib/supabase";

const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(
    () => localStorage.getItem("authToken") || ""
  );
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem("user");
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });
  const [activeuser, setActiveuser] = useState(
    () => localStorage.getItem("activeUser") || ""
  );
  const [status, setStatus] = useState(() =>
    localStorage.getItem("authToken") ? "success" : "idle"
  );
  const [loading, setLoading] = useState(true);

  const persistSession = useCallback((nextUser, nextToken) => {
    if (nextToken) {
      localStorage.setItem("authToken", nextToken);
      setToken(nextToken);
    }
    if (nextUser) {
      localStorage.setItem("user", JSON.stringify(nextUser));
      localStorage.setItem("activeUser", nextUser.email);
      setUser(nextUser);
      setActiveuser(nextUser.email);
      setStatus("success");
    }
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("activeUser");
    localStorage.removeItem("user");
    setUser(null);
    setActiveuser("");
    setStatus("idle");
    setToken("");
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem("authToken");
    if (!activeToken) {
      clearSession();
      setLoading(false);
      return;
    }
    try {
      const response = await fetch(`${process.env.BACKEND}/verify-token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeToken}`,
        },
      });
      const data = await response.json();
      if (response.ok && data.status === "success" && data.user) {
        persistSession(data.user, activeToken);
      } else {
        clearSession();
      }
    } catch {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          setUser(parsed);
          setActiveuser(parsed.email);
          setStatus("success");
        } catch {
          clearSession();
        }
      }
    } finally {
      setLoading(false);
    }
  }, [clearSession, persistSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const logout = useCallback(() => {
    clearSession();
    const supabase = getSupabaseClient();
    if (supabase) {
      supabase.auth.signOut().catch(() => {});
    }
  }, [clearSession]);

  const value = {
    user,
    setUser,
    activeuser,
    setActiveuser,
    token,
    setToken,
    status,
    setStatus,
    loading,
    persistSession,
    refreshUser,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
};

export default AuthProvider;
