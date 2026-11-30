"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send, Trash2 } from "lucide-react";

const EMOJIS = ["🌱", "☀️", "💛", "🌿", "🥹"];

interface MemoryDetailActionsProps {
  memoryId: string;
  isOwner: boolean;
  isLoggedIn: boolean;
  initialReactions: Array<{ emoji: string; userId: string }>;
  currentUserId?: string | null;
}

export function MemoryDetailActions({
  memoryId,
  isOwner,
  isLoggedIn,
  initialReactions,
  currentUserId,
}: MemoryDetailActionsProps) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function toggleReaction(emoji: string) {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    await fetch(`/api/memories/${memoryId}/reactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emoji }),
    });
    router.refresh();
  }

  async function handleComment(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/memories/${memoryId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: comment.trim() }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Không thể gửi bình luận.");
      } else {
        setComment("");
        router.refresh();
      }
    } catch {
      setError("Lỗi kết nối khi gửi bình luận.");
    } finally {
      setSending(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Bạn có chắc muốn xóa ký ức này không?")) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/memories/${memoryId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/garden");
        router.refresh();
      } else {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Không thể xóa ký ức.");
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {EMOJIS.map((emoji) => {
            const count = initialReactions.filter((r) => r.emoji === emoji).length;
            const active = Boolean(
              currentUserId &&
                initialReactions.some(
                  (r) => r.emoji === emoji && r.userId === currentUserId
                )
            );
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => toggleReaction(emoji)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-all flex items-center gap-1.5 ${
                  active
                    ? "bg-primary-fixed text-on-primary-fixed shadow-sm"
                    : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
                }`}
              >
                <span>{emoji}</span>
                {count > 0 && <span className="text-xs font-semibold">{count}</span>}
              </button>
            );
          })}
        </div>

        {isOwner && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-error bg-error-container/50 hover:bg-error-container transition-colors"
          >
            {deleting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            <span>Xóa ký ức</span>
          </button>
        )}
      </div>

      {isLoggedIn && (
        <form onSubmit={handleComment} className="flex gap-2">
          <input
            type="text"
            placeholder="Viết vài lời nhắn gửi cho ký ức này..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-xl bg-surface border border-outline-variant/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <button
            type="submit"
            disabled={sending || !comment.trim()}
            className="px-4 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container disabled:opacity-60 inline-flex items-center gap-1.5"
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>Gửi</span>
          </button>
        </form>
      )}

      {error && <p className="text-xs text-error">{error}</p>}
    </div>
  );
}
