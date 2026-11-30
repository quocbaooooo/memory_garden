"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Images, Plus, Search, Shuffle, Sprout, X } from "lucide-react";
import type { GardenItem } from "./GardenView";
import { PLANT_META } from "./labels";
import { MemoryCard, type MemoryCardItem } from "./MemoryCard";

const monthFormat = new Intl.DateTimeFormat("vi-VN", {
  month: "long",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});

export function GardenMemoryGallery({ garden, memories, initialPlantId, onClose }: {
  garden: GardenItem;
  memories: MemoryCardItem[];
  initialPlantId: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const router = useRouter();
  const [plantId, setPlantId] = useState(initialPlantId);
  const [view, setView] = useState<"gallery" | "months">("gallery");
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase("vi");
  const visible = memories.filter((memory) => (
    (plantId === "all" || memory.plant?.id === plantId) &&
    (!query || [memory.title, memory.story, memory.location].some((value) => value?.toLocaleLowerCase("vi").includes(query)))
  ));
  const groups = new Map<string, MemoryCardItem[]>();
  if (view === "months") {
    for (const memory of visible) {
      const month = monthFormat.format(new Date(memory.memoryDate));
      const group = groups.get(month) ?? [];
      group.push(memory);
      groups.set(month, group);
    }
  }
  const cover = visible[0]?.media?.find((item) => item.fileType === "image");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function openRandomMemory() {
    const memory = visible[Math.floor(Math.random() * visible.length)];
    if (!memory) return;
    dialogRef.current?.close();
    router.push(`/memories/${memory.id}`);
  }

  const cardGrid = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-6xl overflow-hidden rounded-[26px] bg-surface p-0 text-on-surface shadow-2xl backdrop:bg-inverse-surface/55 sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-3rem)]"
    >
      <div className="max-h-[inherit] overflow-y-auto overscroll-contain">
        <header className="relative isolate flex min-h-48 items-center overflow-hidden bg-gradient-to-br from-primary-fixed/70 via-surface-container-low to-secondary-container/75 px-5 py-7 sm:px-8">
          {cover && (
            <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 hidden w-[43%] overflow-hidden sm:block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover.fileUrl} alt="" className="size-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-surface-container-low via-surface-container-low/15 to-transparent" />
            </div>
          )}
          <button type="button" aria-label="Đóng bộ sưu tập" onClick={() => dialogRef.current?.close()} className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-surface text-on-surface shadow-sm hover:bg-primary-fixed">
            <X aria-hidden="true" className="size-5" />
          </button>
          <div className={`min-w-0 pr-8 ${cover ? "sm:max-w-[60%]" : ""}`}>
            <p className="flex items-center gap-2 text-sm font-semibold text-primary">
              <Sprout aria-hidden="true" className="size-4 shrink-0" />
              <span className="break-words">{garden.name}</span>
            </p>
            <h2 id={titleId} className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-4xl">Những hạt giống đã gieo</h2>
            <p className="mt-2 text-sm text-on-surface-variant">{memories.length} ký ức trong vườn · {garden.plants.length} luống cây</p>
            {memories.length > 0 && (
              <button type="button" onClick={openRandomMemory} disabled={!visible.length} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-3.5 py-2.5 text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-50">
                <Shuffle aria-hidden="true" className="size-4 shrink-0" /> Mở một ký ức bất ngờ
              </button>
            )}
          </div>
        </header>

        <div className="space-y-5 px-4 py-5 sm:px-7 sm:py-6">
          {memories.length > 0 && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex min-w-0 flex-1 basis-52 items-center gap-2 rounded-xl border border-outline-variant/40 bg-surface-container-lowest px-3 py-2.5 focus-within:border-primary">
                  <Search aria-hidden="true" className="size-4 shrink-0 text-primary" />
                  <span className="sr-only">Tìm trong bộ sưu tập</span>
                  <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm ký ức, địa điểm…" className="w-full min-w-0 text-sm outline-none" />
                </label>
                <div role="group" aria-label="Cách xem ký ức" className="flex gap-1 rounded-xl bg-surface-container-low p-1 text-xs font-semibold">
                  <button type="button" onClick={() => setView("gallery")} aria-pressed={view === "gallery"} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 aria-pressed:bg-primary-fixed/65 aria-pressed:text-on-primary-fixed">
                    <Images aria-hidden="true" className="size-4" /> Bộ sưu tập
                  </button>
                  <button type="button" onClick={() => setView("months")} aria-pressed={view === "months"} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 aria-pressed:bg-primary-fixed/65 aria-pressed:text-on-primary-fixed">
                    <CalendarDays aria-hidden="true" className="size-4" /> Theo tháng
                  </button>
                </div>
              </div>
              <div role="group" aria-label="Chọn luống cây" className="flex flex-wrap gap-2">
                {[{ id: "all", name: "Tất cả luống cây" }, ...garden.plants.map((plant) => ({ id: plant.id, name: `${PLANT_META[plant.type].emoji} ${plant.name}` }))].map((plant) => (
                  <button key={plant.id} type="button" aria-pressed={plantId === plant.id} onClick={() => setPlantId(plant.id)} className="max-w-full break-words rounded-full border border-outline-variant/40 bg-surface-container-lowest px-3 py-1.5 text-sm font-medium hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary-fixed/55 aria-pressed:text-on-primary-fixed">
                    {plant.name}
                  </button>
                ))}
              </div>
              <p role="status" className="text-xs text-on-surface-variant">{visible.length} ký ức đang hiển thị</p>
            </>
          )}

          {!visible.length ? (
            <div className="rounded-2xl bg-surface-container-low p-6 text-center sm:p-10">
              <Sprout aria-hidden="true" className="mx-auto mb-2 size-7 text-primary" />
              <h3 className="font-display text-lg font-semibold">
                {query ? "Không tìm thấy ký ức phù hợp" : plantId !== "all" ? "Luống cây này chưa có ký ức" : "Khu vườn đang chờ hạt giống đầu tiên"}
              </h3>
              {memories.length > 0 ? (
                <button type="button" onClick={() => { setSearch(""); setPlantId("all"); }} className="mt-3 text-sm font-semibold text-primary hover:underline">Xem lại toàn bộ ký ức</button>
              ) : (
                <Link href="/memories/new" className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-sm font-semibold text-on-primary">
                  <Plus aria-hidden="true" className="size-4" /> Gieo hạt mới
                </Link>
              )}
            </div>
          ) : view === "gallery" && visible.length === 1 ? (
            <MemoryCard memory={visible[0]} wide />
          ) : view === "gallery" ? (
            <div className={cardGrid}>
              {visible.map((memory) => <MemoryCard key={memory.id} memory={memory} />)}
            </div>
          ) : (
            [...groups.entries()].map(([month, items]) => (
              <section key={month} className="border-l-2 border-primary-fixed pl-3 sm:pl-5">
                <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-primary">
                  <CalendarDays aria-hidden="true" className="size-4" />
                  <span className="first-letter:uppercase">{month}</span>
                </h3>
                <div className={cardGrid}>
                  {items.map((memory) => <MemoryCard key={memory.id} memory={memory} />)}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </dialog>
  );
}
