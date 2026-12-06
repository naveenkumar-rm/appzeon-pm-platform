
import api from "./api";

import type {
  ActivityFilters,
  ActivityListResponse,
} from "@/types/activity";

export const activityService = {
  async getActivities(
    filters: ActivityFilters = {}
  ): Promise<ActivityListResponse> {
    const response = await api.get<ActivityListResponse>(
      "/activity",
      { params: filters }
    );

    return response.data;
  },

  async getTaskActivities(
    taskId: number,
    page = 1,
    pageSize = 10
  ): Promise<ActivityListResponse> {
    const response = await api.get<ActivityListResponse>(
      `/activity/task/${taskId}`,
      {
        params: {
          page,
          page_size: pageSize,
        },
      }
    );

    return response.data;
  },

  async getProjectActivities(
    projectId: number,
    page = 1,
    pageSize = 10
  ): Promise<ActivityListResponse> {
    const response = await api.get<ActivityListResponse>(
      `/activity/project/${projectId}`,
      {
        params: {
          page,
          page_size: pageSize,
        },
      }
    );

    return response.data;
  },
};
