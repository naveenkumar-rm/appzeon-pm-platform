
import type { User, UserRole } from "./auth";

export interface UserCreate {
  full_name: string;
  email: string;
  password: string;
  role: "project_manager" | "developer";
}

export interface UserUpdate {
  full_name?: string;
  email?: string;
}

export interface UserFilters {
  page?: number;
  page_size?: number;
  search?: string;
  role?: UserRole;
  is_active?: boolean;
}

export interface UserListResponse {
  items: User[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
