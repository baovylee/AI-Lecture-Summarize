import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { login as apiLogin, signup as apiSignup, fetchCurrentUser } from "./api/authApi";
import { setAuthToken } from "./api/lectureApi";

const AuthContext = createContext(null);

const TOKEN_STORAGE_KEY = "ai_lecture_support_token";

/**
 * Provides auth state (current user, loading, login/signup/logout actions)
 * to the whole app. On mount, checks localStorage for a previously saved
 * token and verifies it's still valid via GET /api/auth/me — if it's
 * expired or invalid, the user is signed out silently.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken) {
      setIsCheckingSession(false);
      return;
    }

    setAuthToken(storedToken);
    fetchCurrentUser(storedToken)
      .then((currentUser) => setUser(currentUser))
      .catch(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setAuthToken(null);
      })
      .finally(() => setIsCheckingSession(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user: loggedInUser } = await apiLogin(email, password);
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    setAuthToken(token);
    setUser(loggedInUser);
  }, []);

  const signup = useCallback(async (email, password) => {
    const { token, user: newUser } = await apiSignup(email, password);
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    setAuthToken(token);
    setUser(newUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setAuthToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isCheckingSession, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
