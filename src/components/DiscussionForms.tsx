"use client";

import { useActionState, useState } from "react";
import type { Mood } from "@prisma/client";
import { ImagePlus, Link2, Loader2, MessageSquare, Music2, Send, Sparkles, X } from "lucide-react";
import { openSpotifyDiscussion, postDiscussionComment } from "@/app/discussions/actions";
import { compressImageIfNeeded } from "@/lib/image-compress";
import { MOOD_META } from "./labels";

export function OpenSpotifyDiscussion() {
  const [error, action, pending] = useActionState(openSpotifyDiscussion, "");
  const [link, setLink] = useState("");

  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="discussion-spotify" className="text-sm font-semibold">Thảo luận về một bài hát Spotify</label>
      <div className="flex flex-wrap gap-2">
        <input id="discussion-spotify" name="link" type="url" required maxLength={2048}
          value={link} onChange={(event) => setLink(event.target.value)}
          placeholder="Dán link bài hát Spotify"
          className="min-w-0 flex-1 basis-48 rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-3 py-2 text-sm" />
        <button disabled={pending} className="inline-flex items-center gap-2 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-on-primary disabled:opacity-60">
          <Link2 aria-hidden="true" className="size-4" />
          {pending ? "Đang mở…" : "Mở thảo luận"}
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
    </form>
  );
}

export function DiscussionCommentForm({ topicId }: { topicId: string }) {
  const [state, action, pending] = useActionState(postDiscussionComment.bind(null, topicId), { error: "", revision: 0 });
  const [mode, setMode] = useState<"quick" | "rich">("rich");
  const [draft, setDraft] = useState({
    revision: 0,
    title: "",
    content: "",
    mood: "NHO" as Mood,
    spotifyLink: "",
    images: [] as string[],
  });
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const current = draft.revision === state.revision
    ? draft
    : { revision: state.revision, title: "", content: "", mood: "NHO" as Mood, spotifyLink: "", images: [] as string[] };

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    if (current.images.length + files.length > 4) {
      setUploadError("Mỗi bài thảo luận đính kèm tối đa 4 ảnh khoảnh khắc.");
      e.target.value = "";
      return;
    }

    setUploading(true);
    setUploadError("");
    try {
      const signRes = await fetch("/api/cloudinary/sign", { method: "POST" });
      const signData = (await signRes.json()) as {
        cloudName?: string;
        apiKey?: string;
        timestamp?: number;
        folder?: string;
        signature?: string;
        error?: string;
      };
      if (!signRes.ok || !signData.cloudName || !signData.apiKey || !signData.signature) {
        throw new Error(signData.error ?? "Chưa cấu hình Cloudinary trong .env.");
      }

      const uploaded: string[] = [];
      for (const rawFile of files) {
        const processedFile = await compressImageIfNeeded(rawFile);
        const formData = new FormData();
        formData.append("file", processedFile);
        formData.append("api_key", signData.apiKey);
        formData.append("timestamp", String(signData.timestamp));
        formData.append("signature", signData.signature);
        formData.append("folder", signData.folder ?? "memory-garden");

        const uploadRes = await fetch(
          `https://api.cloudinary.com/v1_1/${signData.cloudName}/image/upload`,
          { method: "POST", body: formData }
        );
        const uploadJson = (await uploadRes.json()) as {
          secure_url?: string;
          error?: { message?: string };
        };
        if (!uploadRes.ok || !uploadJson.secure_url) {
          throw new Error(uploadJson.error?.message ?? "Tải ảnh lên Cloudinary thất bại.");
        }
        uploaded.push(uploadJson.secure_url);
      }

      setDraft({ ...current, images: [...current.images, ...uploaded] });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Không thể tải ảnh lên.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <form action={action} className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-on-surface">
          {mode === "rich" ? "Tạo bài thảo luận & chia sẻ cảm nhận" : "Viết bình luận nhanh"}
        </span>
        <div role="group" aria-label="Chế độ viết thảo luận" className="inline-flex rounded-full bg-surface-container p-1 text-xs font-semibold">
          <button
            type="button"
            aria-pressed={mode === "rich"}
            onClick={() => setMode("rich")}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
              mode === "rich" ? "bg-primary text-on-primary shadow-2xs" : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Sparkles className="size-3.5" /> Tạo thảo luận
          </button>
          <button
            type="button"
            aria-pressed={mode === "quick"}
            onClick={() => setMode("quick")}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
              mode === "quick" ? "bg-primary text-on-primary shadow-2xs" : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <MessageSquare className="size-3.5" /> Bình luận nhanh
          </button>
        </div>
      </div>

      {mode === "rich" && (
        <div className="grid gap-3 rounded-2xl border border-outline-variant/30 bg-surface-container-low/60 p-3.5 sm:grid-cols-2">
          <input
            type="text"
            name="title"
            maxLength={140}
            value={current.title}
            onChange={(e) => setDraft({ ...current, title: e.target.value })}
            placeholder="Tiêu đề cảm nhận (ví dụ: Cảnh cuối làm mình nhớ mãi...)"
            className="rounded-xl border border-outline-variant/40 bg-surface px-3.5 py-2 text-sm sm:col-span-2"
          />

          <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant">
            Cảm xúc khi xem / nghe
            <select
              name="mood"
              value={current.mood}
              onChange={(e) => setDraft({ ...current, mood: e.target.value as Mood })}
              className="rounded-xl border border-outline-variant/40 bg-surface px-3 py-2 text-sm font-normal text-on-surface"
            >
              {(Object.keys(MOOD_META) as Mood[]).map((m) => (
                <option key={m} value={m}>
                  {MOOD_META[m].emoji} {MOOD_META[m].label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant">
            <span className="inline-flex items-center gap-1">
              <Music2 className="size-3.5 text-primary" /> Gắn nhạc Spotify (tùy chọn)
            </span>
            <input
              type="url"
              name="spotifyLink"
              maxLength={2048}
              value={current.spotifyLink}
              onChange={(e) => setDraft({ ...current, spotifyLink: e.target.value })}
              placeholder="Dán link bài hát Spotify..."
              className="rounded-xl border border-outline-variant/40 bg-surface px-3 py-2 text-sm font-normal text-on-surface"
            />
          </label>

          <div className="flex flex-col gap-2 sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-on-surface-variant">
                Ảnh khoảnh khắc ({current.images.length}/4)
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary-fixed/70 px-3 py-1.5 text-xs font-semibold text-on-primary-fixed hover:bg-primary-fixed">
                {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <ImagePlus className="size-3.5" />}
                <span>{uploading ? "Đang tải ảnh..." : "Thêm hình khoảnh khắc"}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploading || current.images.length >= 4}
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            <input type="hidden" name="imageUrls" value={JSON.stringify(current.images)} />
            {uploadError && <p role="alert" className="text-xs text-error">{uploadError}</p>}
            {current.images.length > 0 && (
              <div className="grid grid-cols-4 gap-2">
                {current.images.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="relative aspect-square overflow-hidden rounded-xl border border-outline-variant/30 bg-surface">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" className="size-full object-cover" />
                    <button
                      type="button"
                      aria-label="Gỡ ảnh"
                      onClick={() =>
                        setDraft({ ...current, images: current.images.filter((_, i) => i !== idx) })
                      }
                      className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-black/65 text-white hover:bg-error"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <textarea
        id="discussion-comment"
        name="content"
        rows={4}
        maxLength={1000}
        required
        value={current.content}
        onChange={(event) => setDraft({ ...current, content: event.target.value })}
        disabled={pending}
        placeholder={mode === "rich" ? "Chia sẻ cảm nhận, kỷ niệm hoặc phân tích của bạn về chủ đề này..." : "Bạn nghĩ gì về chủ đề này?"}
        className="w-full rounded-xl border border-outline-variant/50 bg-surface px-4 py-3 text-sm"
      />
      {state.error && <p role="alert" className="text-sm text-error">{state.error}</p>}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-on-surface-variant">{current.content.length}/1.000</span>
        <button
          disabled={pending || uploading || !current.content.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary disabled:opacity-50"
        >
          <Send aria-hidden="true" className="size-4" />
          {pending ? "Đang đăng…" : mode === "rich" ? "Đăng bài thảo luận" : "Gửi bình luận"}
        </button>
      </div>
    </form>
  );
}
