
export type ProjectStatus =
  | "planned"
  | "in_progress"
  | "completed"
  | "on_hold";

export interface Project {
  id: number;
  name: string;
  description: string | null;
  status: ProjectStatus;
  manager_id: number | null;
  created_by: number;
  start_date: string | null;
  deadline: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
  status: ProjectStatus;
  manager_id?: number | null;
  start_date?: string | null;
  deadline?: string | null;
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  start_date?: string | null;
  deadline?: string | null;
}


export interface ProjectMember {
  id: number;
  project_id: number;
  user_id: number;
  assigned_by: number;
  assigned_at: string;
  full_name: string | null;
  email: string | null;
  is_active: boolean | null;
}


export interface ProjectFilters {
  page?: number;
  page_size?: number;
  search?: string;
  status?: ProjectStatus;
}

export interface ProjectListResponse {
  items: Project[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
