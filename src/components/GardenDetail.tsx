"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Heart, Share2, Sparkles, Sprout, ZoomIn, ZoomOut } from "lucide-react";
import { WATER_COST, type GardenCareState } from "@/lib/garden-care";
import type { GardenMemoryItem } from "./GardenView";
import { GardenCarePanel } from "./GardenCarePanel";
import { GardenLandscape } from "./GardenLandscape";
import { GardenMemoryGallery } from "./GardenMemoryGallery";
import { MemoryCard } from "./MemoryCard";
import { PLANT_META } from "./labels";
import type { PlantType } from "@prisma/client";

const moodFilters = [
  { value: "all", label: "Tất cả", emoji: "✨" },
  { value: "VUI", label: "Vui vẻ", emoji: "☀️" },
  { value: "BINH_YEN", label: "Bình yên", emoji: "🌿" },
  { value: "NHO", label: "Hoài niệm", emoji: "🌙" },
] as const;

type DetailGarden = { id: string; name: string; userId: string; isPublic: boolean; user: { id: string; displayName: string; avatarUrl: string | null }; plants: Array<{ id: string; name: string; type: PlantType; _count: { memories: number } }>; members: Array<{ user: { id: string; displayName: string; avatarUrl: string | null } }> };

export function GardenDetail({ garden, memories, initialCare, currentUserId }: { garden: DetailGarden; memories: GardenMemoryItem[]; initialCare: GardenCareState; currentUserId: string }) {
  const [care, setCare] = useState(initialCare);
  const [isWatering, setIsWatering] = useState(false);
  const [justWatered, setJustWatered] = useState(false);
  const [preview, setPreview] = useState<GardenMemoryItem | null>(null);
  const [galleryPlantId, setGalleryPlantId] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [zoom, setZoom] = useState(1);
  const [notice, setNotice] = useState("");
  const owned = garden.userId === currentUserId;
  const songs = memories.reduce((total, memory) => total + memory.songs.length, 0);
  const visibleMemories = memories.filter((memory) => filter === "all" || (memory.mood === filter));
  const gardenForView = { ...garden, members: garden.members.map(({ user }) => ({ user: { ...user, email: "" } })) };
  const gardenLevel = 1 + Math.floor(care.totalWaterings / 5);

  async function handleWater() {
    if (isWatering) return;
    setIsWatering(true);
    try {
      const res = await fetch(`/api/gardens/${garden.id}/care`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "water" }),
      });
      const data = (await res.json()) as { care?: GardenCareState; message?: string; error?: string };
      if (!res.ok || !data.care) {
        setNotice(data.error ?? "Không thể tưới nước cho khu vườn.");
        return;
      }
      setCare(data.care);
      setJustWatered(true);
      window.setTimeout(() => setJustWatered(false), 1300);
      if (data.message) setNotice(data.message);
    } catch {
      setNotice("Lỗi kết nối khi tưới nước.");
    } finally {
      setIsWatering(false);
    }
  }

  async function handleShare() {
    await navigator.clipboard?.writeText(location.href);
    setNotice("Đã sao chép liên kết khu vườn");
    const shareTask = care.tasks.find((t) => t.id === "share");
    if (care.canCare && shareTask && !shareTask.claimed) {
      try {
        const res = await fetch(`/api/gardens/${garden.id}/care`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "claim", taskId: "share" }),
        });
        const data = (await res.json()) as { care?: GardenCareState };
        if (res.ok && data.care) {
          setCare(data.care);
          setNotice("Đã sao chép liên kết khu vườn (+5 💧 nhiệm vụ chia sẻ!)");
        }
      } catch {
        // Ignore background task error; link is already copied.
      }
    }
  }

  return <div className="space-y-10 py-5">
    <header className="flex flex-wrap items-center justify-between gap-4"><div><div className="flex flex-wrap gap-2"><span className="rounded-full bg-primary-fixed/60 px-3 py-1 text-xs text-primary">{garden.isPublic ? "🌿 Vườn công khai" : "🔒 Vườn riêng tư"}</span><span className="rounded-full bg-tertiary-fixed px-3 py-1 text-xs">Cấp độ {gardenLevel}</span></div><h1 className="mt-3 font-display text-3xl font-semibold sm:text-5xl">{garden.name}</h1><p className="mt-2 text-on-surface-variant">Bởi {garden.user.displayName} · {garden.members.length + 1} người cùng vun trồng</p></div><div className="flex gap-2"><button type="button" onClick={() => void handleShare()} className="flex items-center gap-2 rounded-xl bg-surface-container px-4 py-3"><Share2 size={17}/> Chia sẻ</button>{owned ? <Link href="/memories/new" className="rounded-xl bg-primary px-4 py-3 font-semibold text-white">+ Gieo ký ức</Link> : <button onClick={() => setNotice("Theo dõi đang ở chế độ demo — cần API theo dõi.")} className="rounded-xl bg-primary px-5 py-3 font-semibold text-white"><Heart className="mr-2 inline" size={17}/>Theo dõi</button>}</div></header>
    {notice && <p role="status" className="rounded-xl bg-primary-fixed/50 p-3 text-sm">{notice}<button className="ml-3 underline" onClick={() => setNotice("")}>Đóng</button></p>}
    <section className="overflow-hidden rounded-[24px] bg-emerald-950 p-2 shadow-lg"><div style={{ transform: `scale(${zoom})`, transformOrigin: "center", transition: "transform .2s" }}><GardenLandscape inline garden={gardenForView} memories={memories} currentUserId={currentUserId} onOpenMemories={setGalleryPlantId} waterInfo={{ waterPoints: care.waterPoints, totalWaterings: care.totalWaterings, streakDays: care.streakDays, wateringsToday: care.wateringsToday, waterCost: WATER_COST, canCare: care.canCare, isWatering, justWatered, onWater: () => void handleWater() }}/></div><div className="flex justify-end gap-2 p-2"><button aria-label="Thu nhỏ" onClick={() => setZoom(Math.max(.85, zoom - .1))} className="rounded-full bg-white/90 p-2"><ZoomOut size={18}/></button><button aria-label="Phóng to" onClick={() => setZoom(Math.min(1.2, zoom + .1))} className="rounded-full bg-white/90 p-2"><ZoomIn size={18}/></button></div></section>
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[[memories.length,"Ký ức","📖"],[garden.plants.length,"Cây","🌱"],[songs,"Bài hát","🎵"],[care.totalWaterings,`Lượt tưới · Chuỗi ${care.streakDays}d`,"💧"]].map(([value,label,icon])=><article key={String(label)} className="rounded-2xl bg-white p-5 shadow-sm"><span>{icon}</span><p className="mt-2 text-2xl font-bold">{value}</p><p className="text-sm text-on-surface-variant">{label}</p></article>)}</section>
    <GardenCarePanel gardenId={garden.id} care={care} onCareChange={setCare} onSelectMoodFilter={setFilter} onWater={() => void handleWater()} isWatering={isWatering} waterSplash={justWatered} />
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl border border-outline-variant/20 bg-gradient-to-r from-[#fbf6ed] via-white to-[#f2f7ec] p-5 sm:p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed/60 px-3 py-1 text-xs font-semibold text-primary">
            🌸 Kho ký ức của vườn
          </span>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-3xl font-semibold text-on-surface">Ký ức đang nở</h2>
            <span className="rounded-full bg-surface-container-low px-3 py-0.5 text-xs font-semibold text-on-surface-variant">
              {visibleMemories.length} ký ức
            </span>
          </div>
          <p className="mt-1 text-sm text-on-surface-variant">
            Những khoảnh khắc được lưu giữ và vun trồng cùng năm tháng.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant">
            <Sparkles aria-hidden="true" className="size-3.5 text-primary" /> Cảm xúc
          </span>
          <div role="group" aria-label="Lọc theo cảm xúc" className="inline-flex flex-wrap items-center gap-1 rounded-full border border-outline-variant/25 bg-surface-container-lowest p-1 shadow-xs">
            {moodFilters.map((item) => {
              const active = filter === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(item.value)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${active ? "bg-primary text-on-primary shadow-xs" : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"}`}
                >
                  <span aria-hidden="true">{item.emoji}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visibleMemories.map((memory)=><div key={memory.id}><MemoryCard memory={memory}/><button onClick={()=>setPreview(memory)} className="mt-2 text-sm font-semibold text-primary">Xem nhanh ký ức ↗</button></div>)}</div>
      {!visibleMemories.length&&<p className="rounded-2xl bg-white p-6 text-center text-on-surface-variant">Khu vườn đang chờ thêm những ký ức mới.</p>}
    </section>
    <footer className="relative overflow-hidden rounded-3xl border border-primary/15 bg-gradient-to-br from-[#f8f1e3] via-[#eff5e7] to-[#e2edd6] p-7 sm:p-9">
      <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-primary shadow-2xs">
            <Sprout aria-hidden="true" className="size-3.5" /> Memory Garden
          </span>
          <h2 className="mt-3 font-display text-2xl font-semibold text-on-surface sm:text-3xl">
            Mỗi ký ức đều xứng đáng được nâng niu
          </h2>
          <p className="mt-1.5 text-sm text-on-surface-variant">
            Gieo thêm một hạt giống mới hôm nay để khu vườn luôn xanh tươi và đầy ắp kỷ niệm.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={currentUserId ? "/memories/new" : "/register"}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary shadow-sm transition hover:bg-primary-container"
          >
            <span>+ Gieo ký ức mới</span>
          </Link>
          <Link
            href={currentUserId ? "/garden" : "/explore"}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-outline-variant/35 bg-white/90 px-5 py-3 text-sm font-semibold text-on-surface transition hover:bg-white"
          >
            <span>Về vườn của tôi</span>
            <ArrowUpRight aria-hidden="true" className="size-4 text-primary" />
          </Link>
        </div>
      </div>
    </footer>
    {preview&&<div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={()=>setPreview(null)}><div className="max-h-[85vh] w-full max-w-xl overflow-auto rounded-3xl bg-[#fff8f3] p-5" onClick={event=>event.stopPropagation()}><button className="float-right" onClick={()=>setPreview(null)}>Đóng ✕</button><h2 className="font-display text-2xl">{preview.title}</h2><p className="my-3 whitespace-pre-wrap">{preview.story}</p><p className="text-sm text-primary">{preview.plant?PLANT_META[preview.plant.type].emoji:"🌱"} {preview.plant?.name}</p><Link className="mt-4 inline-block font-semibold text-primary" href={`/memories/${preview.id}`}>Mở ký ức đầy đủ ↗</Link></div></div>}
    {galleryPlantId !== null && <GardenMemoryGallery key={`gallery-${garden.id}`} garden={gardenForView} memories={memories} initialPlantId={galleryPlantId} onClose={() => setGalleryPlantId(null)} />}
  </div>;
}
