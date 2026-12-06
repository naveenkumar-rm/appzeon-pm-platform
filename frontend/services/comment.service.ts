
import api from "./api";

import type {
  Comment,
  CommentListResponse,
} from "@/types/comment";

export const commentService = {
  async getComments(
    taskId: number,
    page = 1,
    pageSize = 10
  ): Promise<CommentListResponse> {
    const response = await api.get<CommentListResponse>(
      `/comments/task/${taskId}`,
      {
        params: {
          page,
          page_size: pageSize,
        },
      }
    );

    return response.data;
  },

  async createComment(
    taskId: number,
    content: string
  ): Promise<Comment> {
    const response = await api.post<Comment>(
      "/comments",
      {
        task_id: taskId,
        content,
      }
    );

    return response.data;
  },

  async updateComment(
    id: number,
    content: string
  ): Promise<Comment> {
    const response = await api.patch<Comment>(
      `/comments/${id}`,
      { content }
    );

    return response.data;
  },

  async deleteComment(id: number): Promise<void> {
    await api.delete(`/comments/${id}`);
  },
};
