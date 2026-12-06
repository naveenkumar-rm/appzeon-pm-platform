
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

export interface ActivityListResponse {
  items: Activity[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ActivityFilters {
  page?: number;
  page_size?: number;
  project_id?: number;
  task_id?: number;
  action?: string;
}
