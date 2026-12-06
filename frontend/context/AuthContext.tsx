
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { authService } from "@/services/auth.service";

import type {
  User,
  LoginRequest,
} from "@/types/auth";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<
  AuthContextType | undefined
>(undefined);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initializeAuth() {
      try {
        const token = sessionStorage.getItem(
          "access_token"
        );

        if (token) {
          const currentUser =
            await authService.getCurrentUser();

          setUser(currentUser);
        }
      } catch {
        authService.logout();
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    initializeAuth();
  }, []);

  async function login(
    credentials: LoginRequest
  ): Promise<User> {
    try {
      const response =
        await authService.login(credentials);

      sessionStorage.setItem(
        "access_token",
        response.access_token
      );

      const currentUser =
        await authService.getCurrentUser();

      setUser(currentUser);

      return currentUser;
    } catch (error) {
      authService.logout();
      setUser(null);
      throw error;
    }
  }

  function logout() {
    authService.logout();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used within AuthProvider"
    );
  }

  return context;
}
