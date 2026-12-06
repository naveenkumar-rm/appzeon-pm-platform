
import api from "./api";

import type {
  Task,
  TaskCreate,
  TaskUpdate,
  TaskFilters,
  TaskListResponse,
  TaskStatus,
  TaskReview,
} from "@/types/task";

export const taskService = {
  async getTasks(
    filters: TaskFilters = {}
  ): Promise<TaskListResponse> {
    const response = await api.get<TaskListResponse>(
      "/tasks",
      { params: filters }
    );

    return response.data;
  },

  async getTask(id: number): Promise<Task> {
    const response = await api.get<Task>(
      `/tasks/${id}`
    );

    return response.data;
  },

  async createTask(data: TaskCreate): Promise<Task> {
    const response = await api.post<Task>(
      "/tasks",
      data
    );

    return response.data;
  },

  async updateTask(
    id: number,
    data: TaskUpdate
  ): Promise<Task> {
    const response = await api.patch<Task>(
      `/tasks/${id}`,
      data
    );

    return response.data;
  },

  async deleteTask(id: number): Promise<void> {
    await api.delete(`/tasks/${id}`);
  },

  async assignTask(
    id: number,
    developerId: number
  ): Promise<Task> {
    const response = await api.patch<Task>(
      `/tasks/${id}/assign`,
      { assigned_to: developerId }
    );

    return response.data;
  },

  async updateStatus(
    id: number,
    status: TaskStatus
  ): Promise<Task> {
    const response = await api.patch<Task>(
      `/tasks/${id}/status`,
      { status }
    );

    return response.data;
  },

  async updateProgress(
    id: number,
    progress: number
  ): Promise<Task> {
    const response = await api.patch<Task>(
      `/tasks/${id}/progress`,
      { progress }
    );

    return response.data;
  },

  async reviewTask(
    id: number,
    data: TaskReview
  ): Promise<Task> {
    const response = await api.post<Task>(
      `/tasks/${id}/review`,
      data
    );

    return response.data;
  },
};
