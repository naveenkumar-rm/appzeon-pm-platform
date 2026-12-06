
import api from "./api";

import type {
  Project,
  ProjectCreate,
  ProjectUpdate,
  ProjectMember,
  ProjectFilters,
  ProjectListResponse,
} from "@/types/project";

export const projectService = {
  async getProjects(
    filters: ProjectFilters = {}
  ): Promise<ProjectListResponse> {
    const response = await api.get<ProjectListResponse>(
      "/projects",
      { params: filters }
    );

    return response.data;
  },

  async getProject(id: number): Promise<Project> {
    const response = await api.get<Project>(
      `/projects/${id}`
    );

    return response.data;
  },

  async createProject(
    data: ProjectCreate
  ): Promise<Project> {
    const response = await api.post<Project>(
      "/projects",
      data
    );

    return response.data;
  },

  async updateProject(
    id: number,
    data: ProjectUpdate
  ): Promise<Project> {
    const response = await api.patch<Project>(
      `/projects/${id}`,
      data
    );

    return response.data;
  },

  async deleteProject(id: number): Promise<void> {
    await api.delete(`/projects/${id}`);
  },

  async assignManager(
    projectId: number,
    managerId: number
  ): Promise<Project> {
    const response = await api.patch<Project>(
      `/projects/${projectId}/manager`,
      { manager_id: managerId }
    );

    return response.data;
  },

  async getMembers(
    projectId: number
  ): Promise<ProjectMember[]> {
    const response = await api.get<ProjectMember[]>(
      `/projects/${projectId}/members`
    );

    return response.data;
  },

  async addMember(
    projectId: number,
    userId: number
  ): Promise<ProjectMember> {
    const response = await api.post<ProjectMember>(
      `/projects/${projectId}/members`,
      { user_id: userId }
    );

    return response.data;
  },

  async removeMember(
    projectId: number,
    userId: number
  ): Promise<void> {
    await api.delete(
      `/projects/${projectId}/members/${userId}`
    );
  },
};
