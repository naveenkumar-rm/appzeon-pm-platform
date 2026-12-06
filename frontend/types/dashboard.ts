
import type { UserRole } from "./auth";

export interface UserStatistics {
  total_users: number;
  total_admins: number;
  total_managers: number;
  total_developers: number;
  active_users: number;
  inactive_users: number;
}

export interface ProjectStatistics {
  total_projects: number;
  planned_projects: number;
  in_progress_projects: number;
  completed_projects: number;
  on_hold_projects: number;
  overdue_projects: number;
}

export interface TaskStatistics {
  total_tasks: number;
  assigned_tasks: number;
  unassigned_tasks: number;
  pending_tasks: number;
  in_progress_tasks: number;
  in_review_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  completion_percentage: number;
}

export interface TaskStatusDistribution {
  pending: number;
  in_progress: number;
  in_review: number;
  completed: number;
}

export interface TaskPriorityDistribution {
  low: number;
  medium: number;
  high: number;
  critical: number;
}

export interface Activity {
  id: number;
  user_id: number | null;
  project_id: number | null;
  task_id: number | null;
  action: string;
  description: string;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  created_at: string;
}

export interface DashboardResponse {
  role: UserRole;
  user_statistics: UserStatistics | null;
  project_statistics: ProjectStatistics;
  task_statistics: TaskStatistics;
  task_status_distribution: TaskStatusDistribution;
  task_priority_distribution: TaskPriorityDistribution;
  recent_activity: Activity[];
}
