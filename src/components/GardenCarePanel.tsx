"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Droplets, Flame, Gift, Sparkles, Sprout } from "lucide-react";
import {
  BASE_SEED_IDS,
  SEED_CATALOG,
  WATER_COST,
  type DailyTaskId,
  type GardenCareState,
  type SeedItem,
  type SeedQuestId,
} from "@/lib/garden-care";

interface GardenCarePanelProps {
  gardenId: string;
  care: GardenCareState;
  onCareChange: (next: GardenCareState) => void;
  onSelectMoodFilter: (mood: string) => void;
  onWater?: () => void;
  isWatering?: boolean;
  waterSplash?: boolean;
}

const RARITY_STYLES: Record<SeedItem["rarity"], string> = {
  "Thường": "bg-stone-100 text-stone-700",
  "Hiếm": "bg-sky-100 text-sky-800",
  "Siêu hiếm": "bg-amber-100 text-amber-800",
};

const REEL_LENGTH = 26;
const WIN_INDEX = 21;
const CARD_STEP_PX = 128; // 116px card + 12px gap

function buildReel(winningSeed: SeedItem): SeedItem[] {
  return Array.from({ length: REEL_LENGTH }, (_, idx) =>
    idx === WIN_INDEX ? winningSeed : SEED_CATALOG[idx % SEED_CATALOG.length]
  );
}

export function GardenCarePanel({
  gardenId,
  care,
  onCareChange,
  onSelectMoodFilter,
  onWater,
  isWatering = false,
  waterSplash = false,
}: GardenCarePanelProps) {
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [lastRolled, setLastRolled] = useState<SeedItem | null>(null);
  const [reelItems, setReelItems] = useState<SeedItem[] | null>(null);
  const [reelSpinning, setReelSpinning] = useState(false);
  const [reelSettled, setReelSettled] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  async function callCareApi(payload: Record<string, unknown>, key: string) {
    setBusyAction(key);
    setError("");
    setFeedback("");
    try {
      const res = await fetch(`/api/gardens/${gardenId}/care`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        care?: GardenCareState;
        message?: string;
        error?: string;
        rolledSeed?: SeedItem;
      };
      if (!res.ok || !data.care) {
        setError(data.error ?? "Không thể thực hiện thao tác.");
        return;
      }

      if (key === "open_box" && data.rolledSeed) {
        const won = data.rolledSeed;
        const nextCare = data.care;
        setLastRolled(won);
        setReelSettled(false);
        setReelSpinning(false);
        setReelItems(buildReel(won));

        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            setReelSpinning(true);
          });
        });

        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          setReelSettled(true);
          onCareChange(nextCare);
          if (data.message) setFeedback(data.message);
        }, 2450);
        return;
      }

      onCareChange(data.care);
      if (data.message) setFeedback(data.message);
    } catch {
      setError("Lỗi kết nối khi cập nhật chăm sóc vườn.");
    } finally {
      setBusyAction(null);
    }
  }

  const baseCollected = BASE_SEED_IDS.filter((id) => (care.collectedSeeds[id] ?? 0) > 0).length;
  const isRolling = reelItems !== null && !reelSettled;

  return (
    <div className="space-y-10">
      {/* Bộ sưu tập hạt giống & Blind Box mỗi ngày */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-primary">BLIND BOX MỖI NGÀY</p>
            <h2 className="font-display text-3xl">Bộ sưu tập hạt giống</h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              Mở 1 hạt miễn phí mỗi ngày · Sưu tầm đủ {BASE_SEED_IDS.length} hạt cơ bản để mở khóa{" "}
              <strong className="text-primary">🌠 Hạt Sao Băng</strong> ({baseCollected}/{BASE_SEED_IDS.length}).
            </p>
          </div>

          {care.canCare && (
            <button
              type="button"
              disabled={busyAction !== null || isRolling || care.totalBoxesAvailable <= 0}
              onClick={() => void callCareApi({ action: "open_box" }, "open_box")}
              className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary shadow-sm transition hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-55"
            >
              <Gift className="size-4" />
              <span>
                {busyAction === "open_box" || isRolling
                  ? "Đang quay hạt..."
                  : care.totalBoxesAvailable > 0
                    ? `Mở Blind Box (${care.totalBoxesAvailable} lượt)`
                    : "Hết lượt mở hôm nay"}
              </span>
            </button>
          )}
        </div>

        {/* Hiệu ứng quay & dừng mượt mà khi mở Blind Box */}
        {reelItems && (
          <div className="overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-b from-amber-50/80 via-white to-emerald-50/70 p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between text-xs font-semibold text-primary">
              <span>{reelSettled ? "✨ Đã mở xong vật phẩm!" : "🎁 Đang mở Blind Box..."}</span>
              {reelSettled && (
                <button
                  type="button"
                  onClick={() => {
                    setReelItems(null);
                    setLastRolled(null);
                  }}
                  className="text-on-surface-variant hover:text-on-surface"
                >
                  Đóng
                </button>
              )}
            </div>

            <div className="relative mx-auto h-36 overflow-hidden rounded-2xl bg-surface-container-low/70">
              {/* Kim chỉ ở chính giữa */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2 left-1/2 z-10 w-1 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_12px_rgba(45,106,79,0.55)]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-white/90 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-white/90 to-transparent"
              />

              <div
                className="flex h-full items-center gap-3 pl-[calc(50%-58px)]"
                style={{
                  transform: reelSpinning
                    ? `translateX(-${WIN_INDEX * CARD_STEP_PX}px)`
                    : "translateX(0px)",
                  transition: reelSpinning
                    ? "transform 2.4s cubic-bezier(0.1, 0.85, 0.18, 1)"
                    : "none",
                }}
              >
                {reelItems.map((item, idx) => {
                  const isWinner = reelSettled && idx === WIN_INDEX;
                  return (
                    <div
                      key={`${item.id}-${idx}`}
                      className={`${item.tone} flex h-28 w-[116px] shrink-0 flex-col items-center justify-center rounded-2xl border p-2.5 text-center transition-transform duration-300 ${
                        isWinner
                          ? "scale-105 border-primary ring-2 ring-primary/35 shadow-md"
                          : "border-white/70"
                      }`}
                    >
                      <span className="text-3xl">{item.icon}</span>
                      <p className="mt-1.5 line-clamp-1 text-xs font-bold text-on-surface">
                        {item.name}
                      </p>
                      <span className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${RARITY_STYLES[item.rarity]}`}>
                        {item.rarity}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {reelSettled && lastRolled && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-emerald-50/90 px-4 py-2.5 text-sm text-emerald-950">
                <span>
                  {feedback || `Chúc mừng! Bạn nhận được ${lastRolled.icon} ${lastRolled.name} (${lastRolled.rarity}).`}
                </span>
                <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${RARITY_STYLES[lastRolled.rarity]}`}>
                  {lastRolled.rarity}
                </span>
              </div>
            )}
          </div>
        )}

        {!reelItems && feedback && (
          <p role="status" className="rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">
            {feedback}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-xl bg-error-container/60 px-4 py-2.5 text-sm font-medium text-error">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {SEED_CATALOG.map((seed) => {
            const count = care.collectedSeeds[seed.id] ?? 0;
            const unlocked = count > 0;
            return (
              <button
                key={seed.id}
                type="button"
                onClick={() => onSelectMoodFilter(seed.moodFilter)}
                className={`${seed.tone} relative rounded-2xl p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md ${
                  unlocked ? "" : "opacity-65 grayscale-[35%]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="grid size-12 place-items-center rounded-full bg-white/80 text-3xl shadow-xs">
                    {unlocked ? seed.icon : "🎁"}
                  </span>
                  {unlocked ? (
                    <span className="rounded-full bg-white/90 px-2 py-0.5 text-xs font-bold text-primary">
                      x{count}
                    </span>
                  ) : (
                    <span className="rounded-full bg-black/10 px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
                      Chưa mở
                    </span>
                  )}
                </div>
                <p className="mt-3 font-bold text-on-surface">{seed.name}</p>
                <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${RARITY_STYLES[seed.rarity]}`}>
                  {seed.rarity}
                </span>
                <p className="mt-1.5 text-xs text-on-surface-variant">{seed.example}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Trạm tưới nước + Tích lũy điểm nước + Nhiệm vụ nhận thêm hạt */}
      <section className="grid gap-5 lg:grid-cols-3">
        {/* Cột 1: Trạm tưới nước mỗi ngày */}
        <article className="flex flex-col justify-between rounded-3xl border border-sky-200/60 bg-gradient-to-br from-sky-50 via-white to-emerald-50 p-6 shadow-sm">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-800">
                <Droplets className="size-3.5" /> Trạm tưới nước
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                <Flame className="size-3.5" /> Chuỗi {care.streakDays} ngày
              </span>
            </div>

            <div className="mt-5 flex items-baseline gap-2">
              <span className={`font-display text-4xl font-bold text-sky-900 transition-transform ${waterSplash ? "scale-110" : ""}`}>
                {care.waterPoints}
              </span>
              <span className="text-sm font-semibold text-sky-700">💧 điểm nước</span>
            </div>

            <p className="mt-2 text-sm text-on-surface-variant">
              Mỗi lần tưới tốn <strong>{WATER_COST} 💧</strong>. Hôm nay đã tưới{" "}
              <strong>{care.wateringsToday} lượt</strong> (tổng {care.totalWaterings} lượt).
            </p>
            <p className="mt-1 text-xs text-emerald-700">
              ✨ Tưới đều mỗi 3 ngày liên tiếp nhận thưởng thêm +10 💧!
            </p>
          </div>

          <div className="mt-6 space-y-3">
            {care.canCare ? (
              <button
                type="button"
                disabled={busyAction !== null || isWatering || care.waterPoints < WATER_COST}
                onClick={() => (onWater ? onWater() : void callCareApi({ action: "water" }, "water"))}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-55"
              >
                <Droplets className="size-4" />
                <span>
                  {isWatering || busyAction === "water"
                    ? "Đang tưới nước..."
                    : care.waterPoints >= WATER_COST
                      ? `Tưới nước cho khu vườn (-${WATER_COST} 💧)`
                      : `Cần ${WATER_COST} 💧 để tưới`}
                </span>
              </button>
            ) : (
              <p className="rounded-xl bg-white/80 p-3 text-xs text-on-surface-variant">
                Chỉ chủ vườn và thành viên mới có thể tưới nước cho khu vườn này.
              </p>
            )}

            {care.recentLogs.length > 0 && (
              <div className="rounded-2xl bg-white/75 p-3 text-xs">
                <p className="mb-1.5 font-semibold text-on-surface-variant">Hoạt động gần đây</p>
                <ul className="space-y-1">
                  {care.recentLogs.slice(0, 3).map((log) => (
                    <li key={log.id} className="flex items-center justify-between gap-2 text-on-surface-variant">
                      <span className="truncate">
                        <strong className="text-on-surface">{log.userName}</strong>: {log.note ?? "Chăm vườn"}
                      </span>
                      {log.points !== 0 && (
                        <span className={`shrink-0 font-semibold ${log.points > 0 ? "text-emerald-700" : "text-sky-700"}`}>
                          {log.points > 0 ? `+${log.points}` : log.points} 💧
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </article>

        {/* Cột 2: Nhiều cơ chế tích lũy điểm nước */}
        <article className="rounded-3xl border border-outline-variant/20 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              <Sparkles className="size-3.5" /> Tích lũy điểm nước
            </span>
            <span className="text-xs text-on-surface-variant">Làm mới mỗi ngày</span>
          </div>
          <h3 className="mt-3 font-display text-xl font-semibold">Cơ chế nhận nước 💧</h3>

          <ul className="mt-4 space-y-2.5">
            {care.tasks.map((task) => (
              <li
                key={task.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-surface-container-low/70 p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface">
                    {task.title}{" "}
                    <span className="text-xs font-bold text-sky-700">+{task.points} 💧</span>
                  </p>
                  <p className="text-xs text-on-surface-variant">{task.description}</p>
                </div>
                {task.claimed ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="size-3.5" /> Đã nhận
                  </span>
                ) : task.eligible ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void callCareApi({ action: "claim", taskId: task.id satisfies DailyTaskId }, `claim-${task.id}`)}
                    className="shrink-0 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-55"
                  >
                    {busyAction === `claim-${task.id}` ? "..." : `Nhận +${task.points}`}
                  </button>
                ) : task.id === "memory" ? (
                  <Link
                    href="/memories/new"
                    className="shrink-0 rounded-xl bg-surface-container px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary-fixed"
                  >
                    Gieo ngay
                  </Link>
                ) : task.id === "interact" ? (
                  <Link
                    href="/explore"
                    className="shrink-0 rounded-xl bg-surface-container px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary-fixed"
                  >
                    Khám phá
                  </Link>
                ) : task.id === "discuss" ? (
                  <Link
                    href="/discussions"
                    className="shrink-0 rounded-xl bg-surface-container px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary-fixed"
                  >
                    Thảo luận
                  </Link>
                ) : (
                  <span className="shrink-0 text-xs text-on-surface-variant">Chưa mở</span>
                )}
              </li>
            ))}
          </ul>
        </article>

        {/* Cột 3: Nhiệm vụ hôm nay để kiếm thêm hạt Blind Box */}
        <article className="rounded-3xl border border-amber-200/70 bg-amber-50/80 p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
              <Sprout className="size-3.5" /> Nhiệm vụ hôm nay
            </span>
            <span className="text-xs font-semibold text-amber-800">Thưởng thêm hạt 🎁</span>
          </div>
          <h3 className="mt-3 font-display text-xl font-semibold">Kiếm thêm Blind Box</h3>
          <p className="mt-1 text-xs text-on-surface-variant">
            Hoàn thành từng nhiệm vụ bên dưới để nhận thêm lượt mở hạt giống ngẫu nhiên.
          </p>

          <ul className="mt-4 space-y-2.5">
            {care.seedQuests.map((quest) => (
              <li
                key={quest.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-white/90 p-3 shadow-2xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-on-surface">{quest.title}</p>
                    <span className="text-xs font-bold text-amber-800">
                      {quest.progress}/{quest.target}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant">{quest.description}</p>
                </div>

                {quest.claimed ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="size-3.5" /> Đã nhận
                  </span>
                ) : quest.eligible ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void callCareApi({ action: "claim_quest", questId: quest.id satisfies SeedQuestId }, `quest-${quest.id}`)}
                    className="shrink-0 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-55"
                  >
                    {busyAction === `quest-${quest.id}` ? "..." : "+1 Hộp"}
                  </button>
                ) : quest.id === "song1" ? (
                  <Link
                    href="/memories/new"
                    className="shrink-0 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-200"
                  >
                    Gắn nhạc
                  </Link>
                ) : (
                  <span className="shrink-0 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
                    Chưa xong
                  </span>
                )}
              </li>
            ))}
          </ul>
        </article>
      </section>
    </div>
  );
}
