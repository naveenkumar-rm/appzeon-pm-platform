
export type TaskStatus =
  | "pending"
  | "in_progress"
  | "in_review"
  | "completed";

export type TaskPriority =
  | "low"
  | "medium"
  | "high"
  | "critical";

export interface Task {
  id: number;
  title: string;
  description: string | null;
  project_id: number;
  assigned_to: number | null;
  created_by: number;
  status: TaskStatus;
  priority: TaskPriority;
  progress: number;
  start_date: string | null;
  deadline: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  title: string;
  description?: string | null;
  project_id: number;
  assigned_to?: number | null;
  priority: TaskPriority;
  start_date?: string | null;
  deadline?: string | null;
}

export interface TaskUpdate {
  title?: string;
  description?: string | null;
  priority?: TaskPriority;
  start_date?: string | null;
  deadline?: string | null;
}

export interface TaskFilters {
  page?: number;
  page_size?: number;
  search?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  project_id?: number;
  assigned_to?: number;
  overdue?: boolean;
  sort_by?:
    | "newest"
    | "deadline_asc"
    | "deadline_desc";
}

export interface TaskListResponse {
  items: Task[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TaskReview {
  approved: boolean;
  feedback?: string;
}
