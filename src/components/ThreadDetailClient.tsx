"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Loader2,
  MessageCircle,
  Play,
  Send,
  User,
} from "lucide-react";
import { DiscussionSpotifyPlayer } from "./DiscussionSpotifyPlayer";

export interface ThreadMediaInfo {
  mediaType: "SONG" | "FILM" | "YOUTUBE";
  mediaRefId: string;
  mediaTitle: string;
  mediaSubtitle: string | null;
  mediaImageUrl: string | null;
  mediaExternalUrl: string;
  mediaPreviewUrl: string | null;
}

export interface ThreadCommentItem {
  id: string;
  parentId: string | null;
  content: string;
  createdAt: string;
  user: {
    id: string;
    displayName: string;
    avatarUrl: string | null;
  };
  likes: Array<{ userId: string }>;
}

const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

export function ThreadMediaHeroCard({ media }: { media: ThreadMediaInfo }) {
  const [showPlayer, setShowPlayer] = useState(false);

  const isYouTube = media.mediaType === "YOUTUBE" && media.mediaPreviewUrl;
  const isSpotify =
    media.mediaType === "SONG" && media.mediaRefId.startsWith("spotify-");
  const isItunesPreview =
    media.mediaType === "SONG" &&
    !isSpotify &&
    (Boolean(media.mediaPreviewUrl) || media.mediaRefId.startsWith("apple-"));

  const audioSrc =
    media.mediaPreviewUrl ||
    (media.mediaRefId.startsWith("apple-")
      ? `/api/itunes/preview/${media.mediaRefId.slice(6)}`
      : null);

  return (
    <div className="rounded-[20px] bg-white p-5 sm:p-6 shadow-[0_8px_24px_rgba(45,42,38,0.06)] flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        {media.mediaImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={media.mediaImageUrl}
            alt={media.mediaTitle}
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover shrink-0 shadow-xs"
          />
        )}

        <div className="min-w-0 flex-1">
          <span className="inline-block px-3 py-0.5 rounded-full bg-[#FDF6EC] text-[#5B8C5A] text-xs font-semibold mb-1.5">
            {media.mediaType === "FILM"
              ? "🎬 Phim"
              : media.mediaType === "YOUTUBE"
                ? "▶️ YouTube"
                : "🎵 Bài hát"}
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#2D2A26]">
            {media.mediaTitle}
          </h2>
          {media.mediaSubtitle && (
            <p className="text-sm text-[#7A736A] mt-0.5">
              {media.mediaSubtitle}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5 mt-3">
            {(isYouTube || isSpotify || (isItunesPreview && audioSrc)) && (
              <button
                type="button"
                onClick={() => setShowPlayer((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#5B8C5A] text-white text-xs sm:text-sm font-semibold hover:bg-[#4c794b] transition-colors shadow-xs"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>
                  {media.mediaType === "SONG" ? "▶ Nghe thử" : "▶ Xem trailer"}
                </span>
              </button>
            )}

            <a
              href={media.mediaExternalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#FDF6EC] text-[#2D2A26] text-xs sm:text-sm font-semibold hover:bg-[#f5ebd9] transition-colors"
            >
              <span>
                {media.mediaType === "FILM" ? "▶ Xem trailer / chi tiết" : "Mở link gốc"}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {showPlayer && isYouTube && media.mediaPreviewUrl && (
        <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black">
          <iframe
            title={media.mediaTitle}
            src={`https://www.youtube.com/embed/${encodeURIComponent(
              media.mediaPreviewUrl
            )}?autoplay=1`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        </div>
      )}

      {showPlayer && isSpotify && (
        <DiscussionSpotifyPlayer
          spotifyId={media.mediaRefId.slice("spotify-".length)}
          title={media.mediaTitle}
        />
      )}

      {showPlayer && isItunesPreview && audioSrc && (
        <audio controls autoPlay src={audioSrc} className="w-full" />
      )}
    </div>
  );
}

export function ThreadCommentsSection({
  threadId,
  initialComments,
  currentUserId,
}: {
  threadId: string;
  initialComments: ThreadCommentItem[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const rootComments = initialComments.filter((c) => !c.parentId);
  const repliesByParent = new Map<string, ThreadCommentItem[]>();
  for (const c of initialComments) {
    if (c.parentId) {
      const list = repliesByParent.get(c.parentId) ?? [];
      list.push(c);
      repliesByParent.set(c.parentId, list);
    }
  }

  async function handleSubmitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/discussions/threads/${threadId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim() }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Không thể gửi bình luận.");
      } else {
        setContent("");
        router.refresh();
      }
    } catch {
      setError("Có lỗi kết nối khi gửi bình luận.");
    } finally {
      setSending(false);
    }
  }

  async function handleSubmitReply(parentId: string) {
    if (!replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await fetch(`/api/discussions/threads/${threadId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyText.trim(), parentId }),
      });
      if (res.ok) {
        setReplyText("");
        setReplyingToId(null);
        router.refresh();
      }
    } finally {
      setSendingReply(false);
    }
  }

  async function toggleLike(commentId: string) {
    await fetch(
      `/api/discussions/threads/${threadId}/comments/${commentId}/like`,
      { method: "POST" }
    );
    router.refresh();
  }

  return (
    <section className="rounded-[20px] bg-white p-5 sm:p-7 shadow-[0_6px_20px_rgba(45,42,38,0.05)] flex flex-col gap-5">
      <h3 className="font-display text-xl font-semibold text-[#2D2A26] flex items-center gap-2">
        <MessageCircle className="w-5 h-5 text-[#5B8C5A]" />
        <span>Chia sẻ cùng nhau ({initialComments.length})</span>
      </h3>

      {/* Input */}
      <form onSubmit={handleSubmitComment} className="flex gap-2.5">
        <input
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Chia sẻ cảm nghĩ của bạn..."
          className="flex-1 px-4 py-3 rounded-[20px] bg-[#FFF8E7] text-sm text-[#2D2A26] placeholder:text-[#7A736A] focus:outline-none focus:ring-2 focus:ring-[#5B8C5A]"
        />
        <button
          type="submit"
          disabled={sending || !content.trim()}
          className="inline-flex items-center gap-1.5 px-5 py-3 rounded-[20px] bg-[#5B8C5A] text-white text-sm font-semibold hover:bg-[#4c794b] disabled:opacity-40 disabled:cursor-not-allowed transition-opacity shrink-0"
        >
          {sending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          <span>Gửi</span>
        </button>
      </form>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {rootComments.length === 0 ? (
        <p className="text-sm text-[#7A736A] text-center py-4 bg-[#FDF6EC] rounded-2xl">
          0 bình luận — hãy là người đầu tiên chia sẻ cảm nghĩ của bạn nhé 🌸
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {rootComments.map((comment) => {
            const liked = comment.likes.some(
              (l) => l.userId === currentUserId
            );
            const replies = repliesByParent.get(comment.id) ?? [];

            return (
              <div
                key={comment.id}
                className="rounded-2xl bg-[#FDF6EC] p-4 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#5B8C5A]/15 text-[#5B8C5A] flex items-center justify-center overflow-hidden shrink-0">
                      {comment.user.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={comment.user.avatarUrl}
                          alt={comment.user.displayName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#2D2A26]">
                        {comment.user.displayName}
                      </p>
                      <p className="text-[11px] text-[#7A736A]">
                        {dateFormat.format(new Date(comment.createdAt))}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-[#2D2A26] leading-relaxed whitespace-pre-wrap">
                  {comment.content}
                </p>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => toggleLike(comment.id)}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                      liked
                        ? "bg-[#5B8C5A] text-white"
                        : "bg-white text-[#7A736A] hover:text-[#2D2A26]"
                    }`}
                  >
                    <span>🌸</span>
                    {comment.likes.length > 0 && (
                      <span>{comment.likes.length}</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setReplyingToId(
                        replyingToId === comment.id ? null : comment.id
                      )
                    }
                    className="text-xs font-semibold text-[#5B8C5A] hover:underline"
                  >
                    Trả lời
                  </button>
                </div>

                {replyingToId === comment.id && (
                  <div className="flex gap-2 pt-1 pl-4">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Trả lời ${comment.user.displayName}...`}
                      className="flex-1 px-3.5 py-2 rounded-xl bg-white text-xs text-[#2D2A26] focus:outline-none focus:ring-2 focus:ring-[#5B8C5A]"
                    />
                    <button
                      type="button"
                      disabled={sendingReply || !replyText.trim()}
                      onClick={() => handleSubmitReply(comment.id)}
                      className="px-4 py-2 rounded-xl bg-[#5B8C5A] text-white text-xs font-semibold disabled:opacity-40"
                    >
                      Gửi
                    </button>
                  </div>
                )}

                {replies.length > 0 && (
                  <div className="pl-4 border-l-2 border-[#5B8C5A]/25 flex flex-col gap-2 mt-1">
                    {replies.map((reply) => {
                      const replyLiked = reply.likes.some(
                        (l) => l.userId === currentUserId
                      );
                      return (
                        <div
                          key={reply.id}
                          className="bg-white rounded-xl p-3 flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#2D2A26]">
                              {reply.user.displayName}
                            </span>
                            <span className="text-[11px] text-[#7A736A]">
                              {dateFormat.format(new Date(reply.createdAt))}
                            </span>
                          </div>
                          <p className="text-xs text-[#2D2A26] leading-relaxed">
                            {reply.content}
                          </p>
                          <button
                            type="button"
                            onClick={() => toggleLike(reply.id)}
                            className={`self-start inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              replyLiked
                                ? "bg-[#5B8C5A] text-white"
                                : "bg-[#FDF6EC] text-[#7A736A]"
                            }`}
                          >
                            <span>🌸</span>
                            {reply.likes.length > 0 && (
                              <span>{reply.likes.length}</span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
