
"use client";

import {
  useState,
  useEffect,
  useCallback,
  type FormEvent,
} from "react";

import {
  MessageSquare,
  Send,
  Pencil,
  Trash2,
  Loader2,
  RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";

import { useAuth } from "@/context/AuthContext";
import { commentService } from "@/services/comment.service";
import { getApiError } from "@/utils/api-error";

import Pagination from "@/components/ui/Pagination";

import type {
  Comment,
  CommentListResponse,
} from "@/types/comment";

export default function TaskComments({
  taskId,
  refreshKey,
}: {
  taskId: number;
  refreshKey?: string;
}) {
  const { user } = useAuth();

  const [data, setData] =
    useState<CommentListResponse | null>(null);

  const [content, setContent] = useState("");
  const [editingId, setEditingId] =
    useState<number | null>(null);

  const [editContent, setEditContent] =
    useState("");

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const pageSize = 10;

  const loadComments = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response =
        await commentService.getComments(
          taskId,
          page,
          pageSize
        );

      if (page > Math.max(response.total_pages, 1)) {
        setPage(Math.max(response.total_pages, 1));
        return;
      }

      setData(response);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [taskId, page]);


useEffect(() => {
  let cancelled = false;

  commentService.getComments(
    taskId,
    page,
    pageSize
  )
    .then((response) => {
      if (cancelled) return;

      if (page > Math.max(response.total_pages, 1)) {
        setPage(Math.max(response.total_pages, 1));
        return;
      }

      setData(response);
      setError("");
    })
    .catch((err) => {
      if (!cancelled) {
        setError(getApiError(err));
      }
    })
    .finally(() => {
      if (!cancelled) {
        setLoading(false);
      }
    });

  return () => {
    cancelled = true;
  };
}, [taskId, page, pageSize, refreshKey]);


  async function addComment(event: FormEvent) {
    event.preventDefault();

    if (!content.trim() || saving) return;

    setSaving(true);

    try {
      await commentService.createComment(
        taskId,
        content.trim()
      );

      setContent("");
      toast.success("Comment added successfully.");

      await loadComments();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  }

  async function saveComment(id: number) {
    if (!editContent.trim() || saving) return;

    setSaving(true);

    try {
      await commentService.updateComment(
        id,
        editContent.trim()
      );

      setEditingId(null);
      setEditContent("");

      toast.success("Comment updated.");
      await loadComments();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  }

  async function deleteComment(comment: Comment) {
    if (saving) return;

    if (!window.confirm("Delete this comment?")) {
      return;
    }

    setSaving(true);

    try {
      await commentService.deleteComment(comment.id);

      toast.success("Comment deleted.");
      await loadComments();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="bg-white border border-slate-200
      rounded-xl p-5 shadow-sm space-y-5">

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="text-blue-600" />

          <h2 className="text-lg font-semibold">
            Comments ({data?.total ?? 0})
          </h2>
        </div>

        <button
          onClick={loadComments}
          aria-label="Refresh comments"
          className="p-2 text-slate-500 hover:bg-slate-100
            rounded-lg"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      <form onSubmit={addComment} className="space-y-3">
        <textarea
          aria-label="Write a comment"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write a comment or progress update..."
          rows={3}
          maxLength={5000}
          disabled={saving}
          className="w-full border border-slate-300
            rounded-lg p-3 focus:ring-2
            focus:ring-blue-500 outline-none"
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!content.trim() || saving}
            className="bg-blue-600 text-white rounded-lg
              px-4 py-2.5 flex items-center gap-2
              disabled:opacity-50"
          >
            {saving
              ? <Loader2 size={17} className="animate-spin" />
              : <Send size={17} />}

            Post Comment
          </button>
        </div>
      </form>

      {loading ? (
        <div className="py-8 flex justify-center">
          <Loader2 className="animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <div className="text-center py-6">
          <p className="text-red-600">{error}</p>

          <button
            onClick={loadComments}
            className="text-blue-600 mt-3"
          >
            Try Again
          </button>
        </div>
      ) : !data?.items.length ? (
        <p className="text-center py-8 text-slate-500">
          No comments yet. Start the discussion.
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {data.items.map((comment) => {
            const isOwner = comment.user_id === user?.id;

            const canDelete =
              isOwner || user?.role === "admin";

            const author = isOwner
              ? user?.full_name || "You"
              : `User #${comment.user_id}`;

            return (
              <article
                key={comment.id}
                className="flex items-start gap-3 py-5"
              >
                <div className="w-10 h-10 shrink-0
                  bg-blue-100 text-blue-700 rounded-full
                  flex items-center justify-center font-bold">
                  {author.charAt(0).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap
                    items-center justify-between gap-2">

                    <div>
                      <p className="font-semibold text-sm">
                        {author} {isOwner && "(You)"}
                      </p>

                      <p className="text-xs text-slate-400">
                        {new Date(
                          comment.created_at
                        ).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      {isOwner && (
                        <button
                          disabled={saving}
                          aria-label="Edit comment"
                          onClick={() => {
                            setEditingId(comment.id);
                            setEditContent(comment.content);
                          }}
                          className="text-blue-600 p-1"
                        >
                          <Pencil size={16} />
                        </button>
                      )}

                      {canDelete && (
                        <button
                          disabled={saving}
                          aria-label="Delete comment"
                          onClick={() => deleteComment(comment)}
                          className="text-red-600 p-1"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>

                  {editingId === comment.id ? (
                    <div className="mt-3 space-y-3">
                      <textarea
                        aria-label="Edit comment"
                        value={editContent}
                        maxLength={5000}
                        disabled={saving}
                        onChange={(e) =>
                          setEditContent(e.target.value)
                        }
                        rows={3}
                        className="w-full border
                          border-slate-300 rounded-lg p-3"
                      />

                      <div className="flex gap-3">
                        <button
                          disabled={
                            saving || !editContent.trim()
                          }
                          onClick={() =>
                            saveComment(comment.id)
                          }
                          className="bg-blue-600 text-white
                            px-3 py-2 rounded-lg
                            disabled:opacity-50"
                        >
                          Save
                        </button>

                        <button
                          disabled={saving}
                          onClick={() => setEditingId(null)}
                          className="border rounded-lg px-3 py-2"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-slate-700
                      whitespace-pre-wrap break-words">
                      {comment.content}
                    </p>
                  )}

                  {comment.updated_at !== comment.created_at && (
                    <p className="text-xs text-slate-400 mt-2">
                      Edited
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loading && !error && data && data.total_pages > 1 && (
        <Pagination
          page={page}
          totalPages={data.total_pages}
          total={data.total}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      )}
    </section>
  );
}
