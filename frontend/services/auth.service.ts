
import api from "./api";

import type {
  LoginRequest,
  TokenResponse,
  User,
} from "@/types/auth";

export const authService = {
  async login(
    credentials: LoginRequest
  ): Promise<TokenResponse> {
    const response =
      await api.post<TokenResponse>(
        "/auth/login",
        credentials
      );

    return response.data;
  },

  async getCurrentUser(): Promise<User> {
    const response =
      await api.get<User>("/auth/me");

    return response.data;
  },

  logout(): void {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("access_token");
    }
  },
};
