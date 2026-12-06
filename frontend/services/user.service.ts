
import api from "./api";
import type { User } from "@/types/auth";

import type {
  UserCreate,
  UserUpdate,
  UserFilters,
  UserListResponse,
} from "@/types/user";

export const userService = {
  async getUsers(
    filters: UserFilters = {}
  ): Promise<UserListResponse> {
    const response = await api.get<UserListResponse>(
      "/users",
      { params: filters }
    );

    return response.data;
  },

  async getUser(id: number): Promise<User> {
    const response = await api.get<User>(
      `/users/${id}`
    );

    return response.data;
  },

  async createUser(data: UserCreate): Promise<User> {
    const response = await api.post<User>(
      "/users",
      data
    );

    return response.data;
  },

  async updateUser(
    id: number,
    data: UserUpdate
  ): Promise<User> {
    const response = await api.patch<User>(
      `/users/${id}`,
      data
    );

    return response.data;
  },

  async updateStatus(
    id: number,
    isActive: boolean
  ): Promise<User> {
    const response = await api.patch<User>(
      `/users/${id}/status`,
      { is_active: isActive }
    );

    return response.data;
  },
};
