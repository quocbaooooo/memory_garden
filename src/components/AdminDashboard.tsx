"use client";

import { useState } from "react";
import Link from "next/link";
import type { Mood, Privacy } from "@prisma/client";
import {
  Ban,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  MessageSquare,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Shield,
  ShieldCheck,
  Sparkles,
  Sprout,
  Trash2,
  Users,
} from "lucide-react";
import { MOOD_META, PRIVACY_META } from "./labels";

export interface AdminUserItem {
  id: string;
  email: string;
  displayName: string;
  role: string;
  isBanned: boolean;
  createdAt: string;
  _count: { gardens: number; memories: number; comments: number };
}

export interface AdminTopicItem {
  id: string;
  title: string;
  subtitle: string | null;
  isPinned: boolean;
  updatedAt: string;
  _count: { comments: number };
}

export interface AdminMemoryItem {
  id: string;
  title: string;
  story: string;
  mood: Mood;
  privacy: Privacy;
  isSample: boolean;
  createdAt: string;
  user: { displayName: string; email: string };
  plant: { name: string };
}

export interface AdminCommentItem {
  id: string;
  type: "memory" | "discussion";
  content: string;
  createdAt: string;
  authorName: string;
  authorEmail: string;
  targetTitle: string;
  targetHref: string;
}

export interface AdminSpeciesItem {
  id: string;
  code: string;
  label: string;
  emoji: string;
  accentClass: string;
  description: string;
  isActive: boolean;
  sortOrder: number;
  plantsCount: number;
  isCore: boolean;
}

interface AdminDashboardProps {
  currentUserId: string;
  initialUsers: AdminUserItem[];
  initialTopics: AdminTopicItem[];
  initialMemories: AdminMemoryItem[];
  initialComments: AdminCommentItem[];
  initialSpecies: AdminSpeciesItem[];
}

type TabId = "comments" | "topics" | "samples" | "species" | "users";

export function AdminDashboard({
  currentUserId,
  initialUsers,
  initialTopics,
  initialMemories,
  initialComments,
  initialSpecies,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<TabId>("comments");
  const [users, setUsers] = useState(initialUsers);
  const [topics, setTopics] = useState(initialTopics);
  const [memories, setMemories] = useState(initialMemories);
  const [comments, setComments] = useState(initialComments);
  const [speciesList, setSpeciesList] = useState(initialSpecies);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [newSpeciesLabel, setNewSpeciesLabel] = useState("");
  const [newSpeciesCode, setNewSpeciesCode] = useState("");
  const [newSpeciesEmoji, setNewSpeciesEmoji] = useState("🌷");
  const [newSpeciesDesc, setNewSpeciesDesc] = useState("");
  const [editingSpeciesId, setEditingSpeciesId] = useState<string | null>(null);
  const [editSpeciesLabel, setEditSpeciesLabel] = useState("");
  const [editSpeciesEmoji, setEditSpeciesEmoji] = useState("");
  const [editSpeciesDesc, setEditSpeciesDesc] = useState("");

  const [editingMemoryId, setEditingMemoryId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editStory, setEditStory] = useState("");
  const [editMood, setEditMood] = useState<Mood>("VUI");
  const [editPrivacy, setEditPrivacy] = useState<Privacy>("PUBLIC");
  const [editSample, setEditSample] = useState(false);

  async function deleteComment(item: AdminCommentItem) {
    if (!confirm("Xóa bình luận này?")) return;
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/comments", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: item.type, id: item.id }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Không thể xóa bình luận.");
        return;
      }
      setComments((prev) => prev.filter((c) => !(c.id === item.id && c.type === item.type)));
      setNotice("Đã xóa bình luận.");
    } finally {
      setBusyId(null);
    }
  }

  async function togglePinTopic(topic: AdminTopicItem) {
    setBusyId(topic.id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/topics/${topic.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPinned: !topic.isPinned }),
      });
      const data = (await res.json()) as { topic?: { id: string; isPinned: boolean }; error?: string };
      if (!res.ok || !data.topic) {
        setError(data.error ?? "Không thể cập nhật trạng thái ghim.");
        return;
      }
      setTopics((prev) =>
        prev
          .map((t) => (t.id === topic.id ? { ...t, isPinned: data.topic!.isPinned } : t))
          .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
      );
      setNotice(data.topic.isPinned ? `Đã ghim chủ đề "${topic.title}".` : `Đã bỏ ghim "${topic.title}".`);
    } finally {
      setBusyId(null);
    }
  }

  function startEditMemory(memory: AdminMemoryItem) {
    setEditingMemoryId(memory.id);
    setEditTitle(memory.title);
    setEditStory(memory.story);
    setEditMood(memory.mood);
    setEditPrivacy(memory.privacy);
    setEditSample(memory.isSample);
  }

  async function saveEditMemory(memoryId: string) {
    setBusyId(memoryId);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/memories/${memoryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim(),
          story: editStory.trim(),
          mood: editMood,
          privacy: editPrivacy,
          isSample: editSample,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Không thể cập nhật bài ký ức.");
        return;
      }
      setMemories((prev) =>
        prev.map((m) =>
          m.id === memoryId
            ? {
                ...m,
                title: editTitle.trim(),
                story: editStory.trim(),
                mood: editMood,
                privacy: editPrivacy,
                isSample: editSample,
              }
            : m
        )
      );
      setEditingMemoryId(null);
      setNotice("Đã lưu chỉnh sửa bài mẫu / ký ức.");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleSample(memory: AdminMemoryItem) {
    setBusyId(memory.id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/memories/${memory.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isSample: !memory.isSample }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Không thể đổi trạng thái bài mẫu.");
        return;
      }
      setMemories((prev) =>
        prev.map((m) => (m.id === memory.id ? { ...m, isSample: !m.isSample } : m))
      );
      setNotice(!memory.isSample ? "Đã đánh dấu là bài mẫu." : "Đã bỏ gắn nhãn bài mẫu.");
    } finally {
      setBusyId(null);
    }
  }

  async function updateUser(user: AdminUserItem, patch: { role?: string; isBanned?: boolean }) {
    setBusyId(user.id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as {
        user?: { role: string; isBanned: boolean };
        error?: string;
      };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Không thể cập nhật người dùng.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id
            ? { ...u, role: data.user!.role, isBanned: data.user!.isBanned }
            : u
        )
      );
      setNotice(`Đã cập nhật tài khoản ${user.displayName}.`);
    } finally {
      setBusyId(null);
    }
  }

  async function createSpecies(e: React.FormEvent) {
    e.preventDefault();
    setBusyId("create-species");
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/plant-species", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: newSpeciesLabel,
          code: newSpeciesCode || undefined,
          emoji: newSpeciesEmoji,
          description: newSpeciesDesc,
        }),
      });
      const data = (await res.json()) as { species?: AdminSpeciesItem[]; error?: string };
      if (!res.ok || !data.species) {
        setError(data.error ?? "Không thể thêm giống cây mới.");
        return;
      }
      setSpeciesList(data.species);
      setNewSpeciesLabel("");
      setNewSpeciesCode("");
      setNewSpeciesEmoji("🌷");
      setNewSpeciesDesc("");
      setNotice("Đã thêm giống cây mới.");
    } finally {
      setBusyId(null);
    }
  }

  async function updateSpecies(id: string, patch: { label?: string; emoji?: string; description?: string; isActive?: boolean }) {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/plant-species/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { species?: AdminSpeciesItem[]; error?: string };
      if (!res.ok || !data.species) {
        setError(data.error ?? "Không thể cập nhật giống cây.");
        return;
      }
      setSpeciesList(data.species);
      setEditingSpeciesId(null);
      setNotice("Đã cập nhật giống cây.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteSpecies(item: AdminSpeciesItem) {
    if (!confirm(`Xóa giống cây "${item.label}"?`)) return;
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/plant-species/${item.id}`, { method: "DELETE" });
      const data = (await res.json()) as { species?: AdminSpeciesItem[]; error?: string };
      if (!res.ok || !data.species) {
        setError(data.error ?? "Không thể xóa giống cây.");
        return;
      }
      setSpeciesList(data.species);
      setNotice(`Đã xóa giống cây "${item.label}".`);
    } finally {
      setBusyId(null);
    }
  }

  const tabs: Array<{ id: TabId; label: string; count: number; icon: typeof MessageSquare }> = [
    { id: "comments", label: "Bình luận", count: comments.length, icon: MessageSquare },
    { id: "topics", label: "Ghim chủ đề", count: topics.length, icon: Pin },
    { id: "samples", label: "Bài mẫu & Ký ức", count: memories.length, icon: Sparkles },
    { id: "species", label: "Giống cây", count: speciesList.length, icon: Sprout },
    { id: "users", label: "Người dùng", count: users.length, icon: Users },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="rounded-3xl border border-amber-200/70 bg-gradient-to-br from-amber-50 via-white to-emerald-50 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
              <ShieldCheck className="size-3.5" /> Bảng điều khiển Admin
            </span>
            <h1 className="mt-2 font-display text-3xl font-semibold text-on-surface">
              Quản trị hệ thống Memory Garden
            </h1>
            <p className="mt-1 text-sm text-on-surface-variant">
              Kiểm duyệt bình luận, ghim chủ đề thảo luận, chỉnh sửa bài mẫu và quản trị tài khoản người dùng.
            </p>
          </div>
        </div>
      </header>

      <div role="tablist" aria-label="Danh mục quản trị" className="flex flex-wrap gap-2">
        {tabs.map(({ id, label, count, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? "bg-primary text-on-primary shadow-sm"
                  : "bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low"
              }`}
            >
              <Icon className="size-4" />
              <span>{label}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs ${active ? "bg-white/20 text-white" : "bg-surface-container"}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {notice && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-error-container/60 px-4 py-2.5 text-sm font-medium text-error">
          {error}
        </p>
      )}

      {/* 1. Comments */}
      {tab === "comments" && (
        <section className="space-y-3">
          {comments.length === 0 ? (
            <p className="rounded-2xl bg-surface-container-lowest p-6 text-sm text-on-surface-variant">
              Chưa có bình luận nào.
            </p>
          ) : (
            comments.map((item) => (
              <article
                key={`${item.type}-${item.id}`}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-4 shadow-2xs"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`rounded-full px-2.5 py-0.5 font-semibold ${item.type === "discussion" ? "bg-sky-100 text-sky-800" : "bg-emerald-100 text-emerald-800"}`}>
                      {item.type === "discussion" ? "Thảo luận" : "Ký ức"}
                    </span>
                    <strong className="text-on-surface">{item.authorName}</strong>
                    <span className="text-on-surface-variant">({item.authorEmail})</span>
                    <span>•</span>
                    <Link href={item.targetHref} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                      {item.targetTitle} <ExternalLink className="size-3" />
                    </Link>
                  </div>
                  <p className="text-sm text-on-surface">{item.content}</p>
                </div>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void deleteComment(item)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-error-container/60 px-3 py-2 text-xs font-semibold text-error hover:bg-error-container disabled:opacity-55"
                >
                  <Trash2 className="size-3.5" /> Xóa bình luận
                </button>
              </article>
            ))
          )}
        </section>
      )}

      {/* 2. Pin Topics */}
      {tab === "topics" && (
        <section className="grid gap-3 md:grid-cols-2">
          {topics.length === 0 ? (
            <p className="rounded-2xl bg-surface-container-lowest p-6 text-sm text-on-surface-variant">
              Chưa có chủ đề thảo luận nào được lưu.
            </p>
          ) : (
            topics.map((topic) => (
              <article
                key={topic.id}
                className={`flex items-center justify-between gap-4 rounded-2xl border p-4 shadow-2xs ${
                  topic.isPinned ? "border-amber-300 bg-amber-50/70" : "border-outline-variant/20 bg-surface-container-lowest"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {topic.isPinned && (
                      <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                        📌 Đã ghim
                      </span>
                    )}
                    <Link href={`/discussions/${topic.id}`} className="truncate font-semibold text-on-surface hover:text-primary hover:underline">
                      {topic.title}
                    </Link>
                  </div>
                  <p className="mt-1 truncate text-xs text-on-surface-variant">
                    {topic.subtitle ?? topic.id} · {topic._count.comments} bình luận
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyId === topic.id}
                  onClick={() => void togglePinTopic(topic)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition disabled:opacity-55 ${
                    topic.isPinned
                      ? "bg-stone-200 text-stone-800 hover:bg-stone-300"
                      : "bg-amber-500 text-white hover:bg-amber-600"
                  }`}
                >
                  {topic.isPinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
                  {topic.isPinned ? "Bỏ ghim" : "Ghim chủ đề"}
                </button>
              </article>
            ))
          )}
        </section>
      )}

      {/* 3. Sample Posts & Memories */}
      {tab === "samples" && (
        <section className="space-y-3">
          {memories.map((memory) => {
            const isEditing = editingMemoryId === memory.id;
            return (
              <article
                key={memory.id}
                className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-4 shadow-2xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {memory.isSample && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-900">
                          ⭐ Bài mẫu
                        </span>
                      )}
                      <span className="rounded-full bg-surface-container px-2.5 py-0.5 font-medium">
                        {PRIVACY_META[memory.privacy].label}
                      </span>
                      <span className="rounded-full bg-primary-fixed/60 px-2.5 py-0.5 font-medium text-on-primary-fixed">
                        {MOOD_META[memory.mood].emoji} {MOOD_META[memory.mood].label}
                      </span>
                      <span className="text-on-surface-variant">
                        bởi {memory.user.displayName} · {memory.plant.name}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-on-surface">
                      {memory.title}
                    </h3>
                    <p className="line-clamp-2 text-sm text-on-surface-variant">{memory.story}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === memory.id}
                      onClick={() => void toggleSample(memory)}
                      className="rounded-xl bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-200 disabled:opacity-55"
                    >
                      {memory.isSample ? "Bỏ bài mẫu" : "Đặt làm bài mẫu"}
                    </button>
                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingMemoryId(null) : startEditMemory(memory))}
                      className="inline-flex items-center gap-1 rounded-xl bg-primary-fixed/70 px-3 py-2 text-xs font-semibold text-on-primary-fixed hover:bg-primary-fixed"
                    >
                      <Pencil className="size-3.5" /> {isEditing ? "Đóng" : "Chỉnh sửa"}
                    </button>
                    <Link
                      href={`/memories/${memory.id}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-surface-container px-3 py-2 text-xs font-semibold text-on-surface hover:bg-surface-container-high"
                    >
                      Mở <ExternalLink className="size-3.5" />
                    </Link>
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-4 grid gap-3 border-t border-outline-variant/25 pt-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant sm:col-span-2">
                      Tiêu đề
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="rounded-xl border border-outline-variant/40 bg-surface px-3 py-2 text-sm font-normal text-on-surface"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant">
                      Cảm xúc
                      <select
                        value={editMood}
                        onChange={(e) => setEditMood(e.target.value as Mood)}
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
                      Quyền riêng tư
                      <select
                        value={editPrivacy}
                        onChange={(e) => setEditPrivacy(e.target.value as Privacy)}
                        className="rounded-xl border border-outline-variant/40 bg-surface px-3 py-2 text-sm font-normal text-on-surface"
                      >
                        {(Object.keys(PRIVACY_META) as Privacy[]).map((p) => (
                          <option key={p} value={p}>
                            {PRIVACY_META[p].label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant sm:col-span-2">
                      Nội dung
                      <textarea
                        rows={3}
                        value={editStory}
                        onChange={(e) => setEditStory(e.target.value)}
                        className="rounded-xl border border-outline-variant/40 bg-surface px-3 py-2 text-sm font-normal text-on-surface"
                      />
                    </label>
                    <div className="flex items-center justify-between sm:col-span-2">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-on-surface">
                        <input
                          type="checkbox"
                          checked={editSample}
                          onChange={(e) => setEditSample(e.target.checked)}
                        />
                        Đánh dấu là bài mẫu
                      </label>
                      <button
                        type="button"
                        disabled={busyId === memory.id}
                        onClick={() => void saveEditMemory(memory.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-55"
                      >
                        <Check className="size-3.5" /> Lưu thay đổi
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* 4. Plant Species Management */}
      {tab === "species" && (
        <section className="space-y-5">
          <form
            onSubmit={createSpecies}
            className="grid gap-3 rounded-2xl border border-primary/20 bg-surface-container-lowest p-4 shadow-2xs sm:grid-cols-12"
          >
            <div className="sm:col-span-12">
              <h3 className="font-display text-lg font-semibold text-on-surface">
                Thêm giống cây mới
              </h3>
            </div>
            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant sm:col-span-4">
              Tên giống cây
              <input
                type="text"
                required
                placeholder="Ví dụ: Hoa Tulip"
                value={newSpeciesLabel}
                onChange={(e) => setNewSpeciesLabel(e.target.value)}
                className="rounded-xl border border-outline-variant/40 bg-surface px-3 py-2 text-sm font-normal text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant sm:col-span-3">
              Mã giống (tùy chọn)
              <input
                type="text"
                placeholder="HOA_TULIP"
                value={newSpeciesCode}
                onChange={(e) => setNewSpeciesCode(e.target.value)}
                className="rounded-xl border border-outline-variant/40 bg-surface px-3 py-2 text-sm font-normal text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant sm:col-span-2">
              Emoji
              <input
                type="text"
                required
                value={newSpeciesEmoji}
                onChange={(e) => setNewSpeciesEmoji(e.target.value)}
                className="rounded-xl border border-outline-variant/40 bg-surface px-3 py-2 text-center text-sm font-normal text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant sm:col-span-3">
              Ý nghĩa / mô tả
              <input
                type="text"
                required
                placeholder="Ngọt ngào, khởi đầu mới..."
                value={newSpeciesDesc}
                onChange={(e) => setNewSpeciesDesc(e.target.value)}
                className="rounded-xl border border-outline-variant/40 bg-surface px-3 py-2 text-sm font-normal text-on-surface"
              />
            </label>
            <div className="flex justify-end sm:col-span-12">
              <button
                type="submit"
                disabled={busyId === "create-species"}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-55"
              >
                <Plus className="size-3.5" /> Thêm giống cây
              </button>
            </div>
          </form>

          <div className="grid gap-3 md:grid-cols-2">
            {speciesList.map((item) => {
              const isEditing = editingSpeciesId === item.id;
              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-4 shadow-2xs ${
                    item.isActive ? "border-outline-variant/20 bg-surface-container-lowest" : "border-stone-200 bg-stone-50 opacity-75"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className={`grid size-12 shrink-0 place-items-center rounded-2xl text-2xl ${item.accentClass}`}>
                        {item.emoji}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-display text-lg font-semibold text-on-surface">{item.label}</h4>
                          <span className="rounded-full bg-surface-container px-2 py-0.5 font-mono text-[11px] text-on-surface-variant">
                            {item.code}
                          </span>
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${item.isActive ? "bg-emerald-100 text-emerald-800" : "bg-stone-200 text-stone-700"}`}>
                            {item.isActive ? "Đang mở" : "Đang ẩn"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-on-surface-variant">{item.description}</p>
                        <p className="mt-1 text-xs font-medium text-primary">
                          {item.plantsCount} cây đang trồng trong hệ thống
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditing) {
                            setEditingSpeciesId(null);
                          } else {
                            setEditingSpeciesId(item.id);
                            setEditSpeciesLabel(item.label);
                            setEditSpeciesEmoji(item.emoji);
                            setEditSpeciesDesc(item.description);
                          }
                        }}
                        className="rounded-xl bg-primary-fixed/70 p-2 text-on-primary-fixed hover:bg-primary-fixed"
                        aria-label="Chỉnh sửa giống cây"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void updateSpecies(item.id, { isActive: !item.isActive })}
                        className="rounded-xl bg-surface-container p-2 text-on-surface hover:bg-surface-container-high disabled:opacity-55"
                        aria-label={item.isActive ? "Ẩn giống cây" : "Hiện giống cây"}
                      >
                        {item.isActive ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                      </button>
                      {!item.isCore && (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void deleteSpecies(item)}
                          className="rounded-xl bg-error-container/60 p-2 text-error hover:bg-error-container disabled:opacity-55"
                          aria-label="Xóa giống cây"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div className="mt-3 grid gap-2.5 border-t border-outline-variant/25 pt-3 sm:grid-cols-6">
                      <input
                        type="text"
                        value={editSpeciesLabel}
                        onChange={(e) => setEditSpeciesLabel(e.target.value)}
                        className="rounded-xl border border-outline-variant/40 bg-surface px-3 py-1.5 text-sm sm:col-span-3"
                        placeholder="Tên giống"
                      />
                      <input
                        type="text"
                        value={editSpeciesEmoji}
                        onChange={(e) => setEditSpeciesEmoji(e.target.value)}
                        className="rounded-xl border border-outline-variant/40 bg-surface px-3 py-1.5 text-center text-sm sm:col-span-1"
                        placeholder="Emoji"
                      />
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() =>
                          void updateSpecies(item.id, {
                            label: editSpeciesLabel,
                            emoji: editSpeciesEmoji,
                            description: editSpeciesDesc,
                          })
                        }
                        className="inline-flex items-center justify-center gap-1 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary sm:col-span-2"
                      >
                        <Check className="size-3.5" /> Lưu
                      </button>
                      <input
                        type="text"
                        value={editSpeciesDesc}
                        onChange={(e) => setEditSpeciesDesc(e.target.value)}
                        className="rounded-xl border border-outline-variant/40 bg-surface px-3 py-1.5 text-sm sm:col-span-6"
                        placeholder="Mô tả"
                      />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. User Administration */}
      {tab === "users" && (
        <section className="space-y-3">
          {users.map((u) => {
            const isSelf = u.id === currentUserId;
            return (
              <article
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-4 shadow-2xs"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm text-on-surface">{u.displayName}</strong>
                    <span className="text-xs text-on-surface-variant">{u.email}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${u.role === "ADMIN" ? "bg-amber-100 text-amber-900" : "bg-surface-container text-on-surface-variant"}`}>
                      {u.role}
                    </span>
                    {u.isBanned && (
                      <span className="rounded-full bg-error-container px-2.5 py-0.5 text-[11px] font-semibold text-error">
                        Đã khóa
                      </span>
                    )}
                    {isSelf && (
                      <span className="rounded-full bg-primary-fixed px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                        Bạn
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    {u._count.gardens} khu vườn · {u._count.memories} ký ức · {u._count.comments} bình luận
                  </p>
                </div>

                {!isSelf && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() => void updateUser(u, { role: u.role === "ADMIN" ? "USER" : "ADMIN" })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-surface-container px-3 py-2 text-xs font-semibold text-on-surface hover:bg-surface-container-high disabled:opacity-55"
                    >
                      <Shield className="size-3.5" />
                      {u.role === "ADMIN" ? "Hạ xuống User" : "Cấp quyền Admin"}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() => void updateUser(u, { isBanned: !u.isBanned })}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-55 ${
                        u.isBanned
                          ? "bg-emerald-100 text-emerald-900 hover:bg-emerald-200"
                          : "bg-error-container/60 text-error hover:bg-error-container"
                      }`}
                    >
                      <Ban className="size-3.5" />
                      {u.isBanned ? "Mở khóa" : "Khóa tài khoản"}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
