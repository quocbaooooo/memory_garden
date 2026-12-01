"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Droplets, Eye, EyeOff, Flame, Images, Shuffle, Sprout, X } from "lucide-react";
import type { GardenItem, GardenMemoryItem } from "./GardenView";
import { GardenSoundtrack } from "./GardenSoundtrack";
import { PLANT_META } from "./labels";
import styles from "./GardenLandscape.module.css";

const seasons = [
  { label: "Xuân", theme: "spring" },
  { label: "Hạ", theme: "summer" },
  { label: "Thu", theme: "autumn" },
  { label: "Đông", theme: "winter" },
] as const;

export interface GardenLandscapeWaterInfo {
  waterPoints: number;
  totalWaterings: number;
  streakDays: number;
  wateringsToday: number;
  waterCost: number;
  canCare: boolean;
  isWatering?: boolean;
  justWatered?: boolean;
  onWater?: () => void;
}

export function GardenLandscape({ garden, memories, currentUserId, onClose, onOpenMemories, inline = false, waterInfo }: {
  garden: GardenItem;
  memories: GardenMemoryItem[];
  currentUserId: string;
  onClose?: () => void;
  onOpenMemories: (plantId: string) => void;
  inline?: boolean;
  waterInfo?: GardenLandscapeWaterInfo;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const titleId = useId();
  const [season, setSeason] = useState<(typeof seasons)[number]["theme"]>("summer");
  const [showPlants, setShowPlants] = useState(true);
  const tracks = memories.flatMap((memory) => memory.songs).filter((song) => /^[A-Za-z0-9]{22}$/.test(song.spotifyId));

  useEffect(() => {
    if (inline) return;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, [inline]);

  const content = (
      <div className={inline ? "overflow-hidden rounded-[22px] bg-surface text-on-surface" : "max-h-[inherit] overflow-y-auto overscroll-contain"}>
        <header className={`${styles.header} relative z-10 grid grid-cols-[minmax(0,1fr)_minmax(0,auto)_auto] items-center gap-2 px-4 py-3 sm:gap-3 sm:px-6 sm:py-4`}>
          <div className="min-w-0">
            <h2 id={titleId} className="break-words font-display text-xl font-semibold sm:text-3xl">{garden.name}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-on-surface-variant">
              <span>{garden.plants.length} cây · {memories.length} ký ức</span>
              {waterInfo && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100/90 px-2.5 py-0.5 font-semibold text-sky-900">
                  <Droplets aria-hidden="true" className="size-3.5 text-sky-600" />
                  <span>{waterInfo.waterPoints} 💧</span>
                  <span className="text-sky-700/70">•</span>
                  <span>{waterInfo.totalWaterings} lượt tưới</span>
                  {waterInfo.streakDays > 0 && (
                    <>
                      <span className="text-sky-700/70">•</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-700">
                        <Flame aria-hidden="true" className="size-3" /> {waterInfo.streakDays}d
                      </span>
                    </>
                  )}
                </span>
              )}
            </div>
          </div>
          {!inline && (
            <button type="button" aria-label="Đóng khu vườn" onClick={() => dialogRef.current?.close()} className="col-start-[-2] row-start-1 grid size-10 shrink-0 place-items-center rounded-full bg-surface-container-low hover:bg-primary-fixed">
              <X aria-hidden="true" className="size-5" />
            </button>
          )}
          <GardenSoundtrack storageKey={`memory-garden:soundtrack:${currentUserId}:${garden.id}`} tracks={tracks} />
        </header>

        <div className={`${styles.landscape} mx-2 isolate overflow-hidden rounded-2xl sm:mx-4`} data-season={season}>
          <div aria-hidden="true" className={styles.scenery} />
          <div aria-hidden="true" className={styles.light} />
          <div aria-hidden="true" className={styles.particles}>
            {Array.from({ length: 16 }, (_, index) => (
              <span key={index} style={{
                left: `${6 + (index * 17) % 88}%`,
                top: `${9 + (index * 23) % 79}%`,
                animationDelay: `${index * -0.65}s`,
                animationDuration: `${6 + index % 5}s`,
              }} />
            ))}
          </div>
          {waterInfo?.justWatered && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-sky-400/15 backdrop-blur-[1px] transition-opacity">
              <div className="animate-bounce rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-sky-800 shadow-lg">
                💧 Đã tưới mát cho khu vườn!
              </div>
            </div>
          )}
          <div className="relative flex min-h-[340px] flex-col gap-4 px-3 py-4 sm:min-h-[430px] sm:px-6">
            <div role="group" aria-label="Chọn mùa cho khung cảnh" className="mx-auto flex max-w-full flex-wrap justify-center gap-0.5 rounded-full bg-surface/95 p-1 text-xs font-semibold shadow-sm sm:gap-1">
              {seasons.map(({ label, theme }) => (
                <button key={theme} type="button" aria-pressed={season === theme} onClick={() => setSeason(theme)} className="rounded-full px-3 py-1.5 hover:bg-primary-fixed/50 aria-pressed:bg-primary aria-pressed:text-on-primary sm:px-4">
                  {label}
                </button>
              ))}
            </div>
            {showPlants && (garden.plants.length ? (
              <ul className="mx-auto mt-auto grid w-full max-w-4xl grid-cols-2 items-start justify-center gap-x-2 gap-y-4 pb-2 sm:gap-x-4 sm:gap-y-5" data-many={garden.plants.length > 2} data-single={garden.plants.length === 1}>
                {garden.plants.map((plant, index) => {
                  const meta = PLANT_META[plant.type];
                  return (
                    <li key={plant.id} className={`${styles.plot} flex min-w-0 justify-center`} style={{ animationDelay: `${Math.min(index, 10) * 55}ms` }}>
                      <button type="button" onClick={() => onOpenMemories(plant.id)} className="group flex min-w-0 max-w-full flex-col items-center gap-1.5 rounded-xl text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                        <span aria-hidden="true" className={`${styles.plant} ${meta.accentClass} grid size-12 place-items-center rounded-full border-2 border-white/85 text-3xl shadow-lg transition-transform group-hover:-translate-y-1 group-hover:scale-110 sm:size-16 sm:text-4xl`}>
                          {meta.emoji}
                        </span>
                        <span className="flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-xl bg-surface/95 px-2.5 py-1.5 text-xs shadow-md transition-colors group-hover:bg-white sm:px-3">
                          <span className="max-w-full break-words font-semibold">{plant.name}</span>
                          <span className="whitespace-nowrap rounded-full bg-primary-fixed/65 px-1.5 py-0.5 text-[11px] font-medium text-on-primary-fixed-variant">{plant._count.memories} ký ức</span>
                          <ArrowUpRight aria-hidden="true" className="hidden size-3 shrink-0 text-primary sm:block" />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mx-auto my-auto rounded-xl bg-surface/95 px-4 py-3 text-sm">Khu vườn đang chờ cây đầu tiên.</p>
            ))}
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
          {showPlants && garden.plants.length > 0 && (
            <p className="inline-flex items-center gap-2 text-xs text-on-surface-variant">
              <Sprout aria-hidden="true" className="size-4 shrink-0 text-primary" /> Chọn một cây để xem ký ức đã gieo.
            </p>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {waterInfo?.canCare && waterInfo.onWater && (
              <button
                type="button"
                disabled={waterInfo.isWatering || waterInfo.waterPoints < waterInfo.waterCost}
                onClick={waterInfo.onWater}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-55"
              >
                <Droplets aria-hidden="true" className="size-4" />
                {waterInfo.isWatering
                  ? "Đang tưới..."
                  : waterInfo.waterPoints >= waterInfo.waterCost
                    ? `Tưới nước (-${waterInfo.waterCost} 💧)`
                    : `Thiếu nước (${waterInfo.waterPoints}/${waterInfo.waterCost} 💧)`}
              </button>
            )}
            {garden.plants.length > 0 && <button type="button" onClick={() => setShowPlants(!showPlants)} className="inline-flex items-center gap-1.5 rounded-xl bg-surface-container-low px-3 py-2 text-xs font-semibold hover:bg-primary-fixed">
              {showPlants ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
              {showPlants ? "Ẩn cây" : "Hiện cây"}
            </button>}
            {memories.length > 0 && <button type="button" onClick={() => {
              const memory = memories[Math.floor(Math.random() * memories.length)];
              if (!inline) dialogRef.current?.close();
              router.push(`/memories/${memory.id}`);
            }} className="inline-flex items-center gap-1.5 rounded-xl bg-surface-container-low px-3 py-2 text-xs font-semibold hover:bg-primary-fixed">
              <Shuffle aria-hidden="true" className="size-4" /> Ký ức ngẫu nhiên
            </button>}
            <button type="button" onClick={() => onOpenMemories("all")} className="inline-flex items-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary hover:bg-primary-container">
              <Images aria-hidden="true" className="size-4" /> Xem tất cả ký ức
            </button>
          </div>
        </footer>
      </div>
  );

  if (inline) return content;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-6xl overflow-hidden rounded-[26px] bg-surface p-0 text-on-surface shadow-2xl backdrop:bg-inverse-surface/60 sm:max-h-[calc(100dvh-2.5rem)] sm:w-[calc(100%-2.5rem)]"
    >
      {content}
    </dialog>
  );
}
