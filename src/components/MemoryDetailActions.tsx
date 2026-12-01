"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Mood, PlantType, Privacy } from "@prisma/client";
import { Check, ImagePlus, Loader2, Pencil, Send, SmilePlus, Trash2, X } from "lucide-react";
import { compressImageIfNeeded } from "@/lib/image-compress";
import { MOOD_META, PLANT_META, PRIVACY_META } from "./labels";

const EMOJIS = ["🌱", "☀️", "💛", "🌿", "🥹", "❤️", "✨", "🫶", "🔥", "🌸"];

export interface EditableMediaItem {
  fileUrl: string;
  fileType: string;
}

export interface EditableMemoryData {
  title: string;
  story: string;
  memoryDate: string;
  location: string;
  mood: Mood;
  privacy: Privacy;
  plantId: string;
  media: EditableMediaItem[];
}

export interface PlantOption {
  id: string;
  name: string;
  type: PlantType;
  gardenName: string;
}

interface MemoryDetailActionsProps {
  memoryId: string;
  isOwner: boolean;
  isLoggedIn: boolean;
  initialReactions: Array<{ emoji: string; userId: string }>;
  currentUserId?: string | null;
  editableMemory?: EditableMemoryData;
  availablePlants?: PlantOption[];
}

export function MemoryDetailActions({
  memoryId,
  isOwner,
  isLoggedIn,
  initialReactions,
  currentUserId,
  editableMemory,
  availablePlants = [],
}: MemoryDetailActionsProps) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [reactions, setReactions] = useState(initialReactions);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const [error, setError] = useState("");

  const [title, setTitle] = useState(editableMemory?.title ?? "");
  const [story, setStory] = useState(editableMemory?.story ?? "");
  const [memoryDate, setMemoryDate] = useState(editableMemory?.memoryDate ?? "");
  const [location, setLocation] = useState(editableMemory?.location ?? "");
  const [mood, setMood] = useState<Mood>(editableMemory?.mood ?? "VUI");
  const [privacy, setPrivacy] = useState<Privacy>(editableMemory?.privacy ?? "PRIVATE");
  const [plantId, setPlantId] = useState(editableMemory?.plantId ?? "");
  const [mediaList, setMediaList] = useState<EditableMediaItem[]>(editableMemory?.media ?? []);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  async function toggleReaction(emoji: string) {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    setShowPicker(false);
    if (currentUserId) {
      setReactions((prev) => {
        const exists = prev.some((r) => r.emoji === emoji && r.userId === currentUserId);
        return exists
          ? prev.filter((r) => !(r.emoji === emoji && r.userId === currentUserId))
          : [...prev, { emoji, userId: currentUserId }];
      });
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

  async function handleMediaUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    if (mediaList.length + files.length > 10) {
      setError("Mỗi ký ức chỉ được lưu tối đa 10 ảnh/video.");
      e.target.value = "";
      return;
    }

    setUploadingMedia(true);
    setError("");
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

      const uploaded: EditableMediaItem[] = [];
      for (const rawFile of files) {
        const processedFile = await compressImageIfNeeded(rawFile);
        const isVideo = processedFile.type.startsWith("video/");
        const formData = new FormData();
        formData.append("file", processedFile);
        formData.append("api_key", signData.apiKey);
        formData.append("timestamp", String(signData.timestamp));
        formData.append("signature", signData.signature);
        formData.append("folder", signData.folder ?? "memory-garden");

        const resourceType = isVideo ? "video" : "image";
        const uploadRes = await fetch(
          `https://api.cloudinary.com/v1_1/${signData.cloudName}/${resourceType}/upload`,
          { method: "POST", body: formData }
        );
        const uploadJson = (await uploadRes.json()) as {
          secure_url?: string;
          error?: { message?: string };
        };
        if (!uploadRes.ok || !uploadJson.secure_url) {
          throw new Error(uploadJson.error?.message ?? "Tải ảnh lên Cloudinary thất bại.");
        }
        uploaded.push({
          fileUrl: uploadJson.secure_url,
          fileType: isVideo ? "video" : "image",
        });
      }

      setMediaList((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải tệp lên.");
    } finally {
      setUploadingMedia(false);
      e.target.value = "";
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !story.trim()) {
      setError("Tiêu đề và câu chuyện không được để trống.");
      return;
    }
    setSaving(true);
    setError("");
    setSavedNotice("");
    try {
      const res = await fetch(`/api/memories/${memoryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          story: story.trim(),
          memoryDate: memoryDate || undefined,
          location: location.trim() || null,
          mood,
          privacy,
          plantId: plantId || undefined,
          media: mediaList,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Không thể cập nhật hạt giống ký ức.");
        return;
      }
      setEditing(false);
      setSavedNotice("Đã lưu tùy chỉnh hạt giống ký ức!");
      router.refresh();
    } catch {
      setError("Lỗi kết nối khi lưu thay đổi.");
    } finally {
      setSaving(false);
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
        <div className="relative flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={showPicker}
            onClick={() => setShowPicker(!showPicker)}
            className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-fixed/50 px-3.5 py-1.5 text-xs font-semibold text-on-primary-fixed transition hover:bg-primary-fixed"
          >
            <SmilePlus className="w-4 h-4 text-primary" />
            <span>Thả cảm xúc</span>
          </button>

          {showPicker && (
            <div
              role="region"
              aria-label="Chọn biểu tượng cảm xúc"
              className="absolute bottom-full left-0 z-20 mb-2 flex flex-wrap gap-1 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-2 shadow-lg"
            >
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => void toggleReaction(emoji)}
                  className="grid size-9 place-items-center rounded-xl text-lg transition hover:scale-110 hover:bg-primary-fixed/60"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {EMOJIS.map((emoji) => {
            const count = reactions.filter((r) => r.emoji === emoji).length;
            if (count === 0) return null;
            const active = Boolean(
              currentUserId &&
                reactions.some(
                  (r) => r.emoji === emoji && r.userId === currentUserId
                )
            );
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => void toggleReaction(emoji)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all flex items-center gap-1.5 ${
                  active
                    ? "bg-primary-fixed text-on-primary-fixed shadow-sm ring-1 ring-primary/30"
                    : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
                }`}
              >
                <span>{emoji}</span>
                <span className="text-xs font-semibold">{count}</span>
              </button>
            );
          })}
        </div>

        {isOwner && (
          <div className="flex flex-wrap items-center gap-2">
            {editableMemory && (
              <button
                type="button"
                aria-expanded={editing}
                onClick={() => {
                  setEditing(!editing);
                  setError("");
                  setSavedNotice("");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary-fixed/70 px-3.5 py-2 text-xs font-semibold text-on-primary-fixed transition-colors hover:bg-primary-fixed"
              >
                {editing ? <X className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                <span>{editing ? "Đóng chỉnh sửa" : "Tùy chỉnh hạt giống"}</span>
              </button>
            )}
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
          </div>
        )}
      </div>

      {savedNotice && (
        <p role="status" className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
          {savedNotice}
        </p>
      )}

      {isOwner && editing && editableMemory && (
        <form
          onSubmit={handleSaveEdit}
          className="flex flex-col gap-4 rounded-2xl border border-primary/20 bg-surface-container-low/70 p-4 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-on-surface">
              Tùy chỉnh hạt giống ký ức
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant sm:col-span-2">
              Tiêu đề
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="rounded-xl border border-outline-variant/40 bg-surface px-3.5 py-2 text-sm font-normal text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant">
              Ngày kỷ niệm
              <input
                type="date"
                value={memoryDate}
                onChange={(e) => setMemoryDate(e.target.value)}
                className="rounded-xl border border-outline-variant/40 bg-surface px-3.5 py-2 text-sm font-normal text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant">
              Địa điểm
              <input
                type="text"
                placeholder="Ví dụ: Đà Lạt, Quán quen..."
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="rounded-xl border border-outline-variant/40 bg-surface px-3.5 py-2 text-sm font-normal text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant">
              Cảm xúc
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value as Mood)}
                className="rounded-xl border border-outline-variant/40 bg-surface px-3.5 py-2 text-sm font-normal text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {(Object.keys(MOOD_META) as Mood[]).map((m) => (
                  <option key={m} value={m}>
                    {MOOD_META[m].emoji} {MOOD_META[m].label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant">
              Quyền riêng tư
              <select
                value={privacy}
                onChange={(e) => setPrivacy(e.target.value as Privacy)}
                className="rounded-xl border border-outline-variant/40 bg-surface px-3.5 py-2 text-sm font-normal text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {(Object.keys(PRIVACY_META) as Privacy[]).map((p) => (
                  <option key={p} value={p}>
                    {PRIVACY_META[p].label}
                  </option>
                ))}
              </select>
            </label>

            {availablePlants.length > 0 && (
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant sm:col-span-2">
                Gắn vào cây
                <select
                  value={plantId}
                  onChange={(e) => setPlantId(e.target.value)}
                  className="rounded-xl border border-outline-variant/40 bg-surface px-3.5 py-2 text-sm font-normal text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {availablePlants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {PLANT_META[p.type].emoji} {p.name} ({p.gardenName})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant sm:col-span-2">
              Câu chuyện
              <textarea
                rows={4}
                required
                value={story}
                onChange={(e) => setStory(e.target.value)}
                className="rounded-xl border border-outline-variant/40 bg-surface px-3.5 py-2 text-sm font-normal text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>

            <div className="flex flex-col gap-2 sm:col-span-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-on-surface-variant">
                  Ảnh &amp; video ({mediaList.length}/10)
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary-fixed/70 px-3 py-1.5 text-xs font-semibold text-on-primary-fixed hover:bg-primary-fixed">
                  {uploadingMedia ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5" />
                  )}
                  <span>{uploadingMedia ? "Đang tải lên..." : "Thêm ảnh / video"}</span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    disabled={uploadingMedia || mediaList.length >= 10}
                    onChange={handleMediaUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {mediaList.length > 0 && (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {mediaList.map((item, idx) => (
                    <div
                      key={`${item.fileUrl}-${idx}`}
                      className="group relative aspect-square overflow-hidden rounded-xl border border-outline-variant/30 bg-surface"
                    >
                      {item.fileType === "video" ? (
                        <video src={item.fileUrl} className="size-full object-cover" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.fileUrl} alt="" className="size-full object-cover" />
                      )}
                      <button
                        type="button"
                        aria-label="Xóa ảnh khỏi ký ức"
                        onClick={() =>
                          setMediaList((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-black/65 text-white transition hover:bg-error"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-on-surface-variant hover:bg-surface"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving || uploadingMedia}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              <span>{saving ? "Đang lưu..." : "Lưu thay đổi"}</span>
            </button>
          </div>
        </form>
      )}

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
