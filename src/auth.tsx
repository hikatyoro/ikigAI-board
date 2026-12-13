import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getToken, onAuthError, setToken, User } from "./api";

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  setUser: (u: User) => void;
}

const AuthContext = createContext<AuthState>(null as unknown as AuthState);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    setToken("");
    setUser(null);
  }, []);

  useEffect(() => {
    onAuthError((code) => {
      if (code === "UNAUTHORIZED") logout();
      if (code === "PROFILE_REQUIRED") setUser((u) => (u ? { ...u, profileDone: false } : u));
    });
    if (!getToken()) {
      setLoading(false);
      return;
    }
    api<{ user: User }>("me")
      .then((r) => setUser(r.user))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [logout]);

  const login = (token: string, u: User) => {
    setToken(token);
    setUser(u);
  };

  return <AuthContext.Provider value={{ user, loading, login, logout, setUser }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
