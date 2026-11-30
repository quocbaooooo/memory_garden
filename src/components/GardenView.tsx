"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PlantType } from "@prisma/client";
import {
  ArrowUpRight,
  Music2,
  Plus,
  Search,
  Sprout,
  Sun,
  TreePine,
  UserPlus,
  Users,
} from "lucide-react";
import { PLANT_META } from "./labels";
import { MemoryCard, type MemoryCardItem } from "./MemoryCard";
import { GardenMemoryGallery } from "./GardenMemoryGallery";
import { GardenLandscape } from "./GardenLandscape";
import type { UsageSummary } from "@/lib/limits";

export interface GardenItem {
  id: string;
  name: string;
  userId: string;
  isPublic: boolean;
  plants: Array<{
    id: string;
    name: string;
    type: PlantType;
    _count: { memories: number };
  }>;
  members: Array<{
    user: { id: string; displayName: string; email: string };
  }>;
}

interface GardenViewProps {
  initialGardens: GardenItem[];
  initialMemories: MemoryCardItem[];
  usage: UsageSummary;
  currentUserId: string;
  userName?: string | null;
}

function getGrowthLabel(memoryCount: number) {
  if (memoryCount >= 5) return "Đang nở hoa rực rỡ";
  if (memoryCount >= 2) return "Đang vươn cành";
  if (memoryCount >= 1) return "Đã nảy mầm";
  return "Hạt giống mới";
}

export function GardenView({
  initialGardens,
  initialMemories,
  usage,
  currentUserId,
  userName,
}: GardenViewProps) {
  const router = useRouter();
  const [selectedGardenId, setSelectedGardenId] = useState<string>(
    initialGardens.find((garden) => garden.userId === currentUserId)?.id ?? initialGardens[0]?.id ?? ""
  );
  const [selectedPlantId, setSelectedPlantId] = useState<string>("all");
  const [galleryPlantId, setGalleryPlantId] = useState<string | null>(null);
  const [showLandscape, setShowLandscape] = useState(false);
  const [searchText, setSearchText] = useState("");

  const [showAddPlant, setShowAddPlant] = useState(false);
  const [plantName, setPlantName] = useState("");
  const [plantType, setPlantType] = useState<PlantType>("HUONG_DUONG");
  const [plantLoading, setPlantLoading] = useState(false);
  const [plantError, setPlantError] = useState("");

  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);

  const activeGarden =
    initialGardens.find((g) => g.id === selectedGardenId) ?? initialGardens[0];

  const songsCount = initialMemories.reduce(
    (acc, m) => acc + (m.songs?.length ?? 0),
    0
  );

  const gardenPlantIds = new Set(activeGarden?.plants.map((plant) => plant.id));
  const gardenMemories = activeGarden
    ? initialMemories.filter((memory) => memory.plant && gardenPlantIds.has(memory.plant.id))
    : initialMemories;

  const filteredMemories = gardenMemories.filter((m) => {
    if (selectedPlantId !== "all" && m.plant?.id !== selectedPlantId) {
      return false;
    }
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      return (
        m.title.toLowerCase().includes(q) ||
        m.story.toLowerCase().includes(q) ||
        (m.location ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function handleCreatePlant(e: React.FormEvent) {
    e.preventDefault();
    if (!activeGarden || !plantName.trim()) return;

    setPlantLoading(true);
    setPlantError("");
    try {
      const res = await fetch("/api/gardens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_plant",
          gardenId: activeGarden.id,
          name: plantName.trim(),
          plantType,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setPlantError(data.error ?? "Không thể thêm cây mới.");
      } else {
        setPlantName("");
        setShowAddPlant(false);
        router.refresh();
      }
    } catch {
      setPlantError("Có lỗi kết nối khi thêm cây.");
    } finally {
      setPlantLoading(false);
    }
  }

  async function handleInviteMember(e: React.FormEvent) {
    e.preventDefault();
    if (!activeGarden || !inviteEmail.trim()) return;

    setInviteLoading(true);
    setInviteMessage("");
    try {
      const res = await fetch("/api/gardens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "invite_member",
          gardenId: activeGarden.id,
          memberEmail: inviteEmail.trim(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        member?: { displayName: string };
      };
      if (!res.ok) {
        setInviteMessage(data.error ?? "Không thể mời bạn bè.");
      } else {
        setInviteMessage(
          `Đã thêm ${data.member?.displayName ?? inviteEmail} vào vườn!`
        );
        setInviteEmail("");
        router.refresh();
      }
    } catch {
      setInviteMessage("Có lỗi kết nối khi gửi lời mời.");
    } finally {
      setInviteLoading(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="@container w-full rounded-[24px] bg-surface-container-low p-5 sm:p-7 shadow-[0_6px_24px_rgba(45,42,38,0.04)] flex flex-col gap-7">
        {/* 1. Header chào đón & hành động */}
        <section className="flex flex-col @min-[70rem]:flex-row @min-[70rem]:items-end justify-between gap-5">
          <div className="flex flex-col gap-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container/60 text-on-secondary-container text-xs font-medium">
                <Sun className="w-3.5 h-3.5 text-primary" />
                Tiết trời dịu mát • Gói Hạt Mầm (Free)
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tertiary-fixed text-tertiary text-xs font-medium">
                <Sprout className="w-3.5 h-3.5" />
                {activeGarden?.name ?? "Vườn của tôi"}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface tracking-tight mt-1">
              Chào bạn{userName ? `, ${userName}` : ""} 🌿
            </h1>
            <p className="text-sm sm:text-base text-on-surface-variant">
              Mảnh vườn của bạn hiện có{" "}
              <strong className="font-semibold text-primary">
                {usage.memoriesCount} ký ức
              </strong>{" "}
              đang được chăm sóc cẩn thận.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-grow sm:flex-grow-0 sm:w-72">
              <Search className="w-4 h-4 text-on-surface-variant/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm ký ức, địa điểm..."
                className="w-full pl-10 pr-4 py-2.5 rounded-[18px] bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/60 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-primary/25"
              />
            </div>

            {activeGarden && activeGarden.userId === currentUserId && (
              <button
                type="button"
                onClick={() => setShowInvite((v) => !v)}
                className="px-4 py-2.5 rounded-[18px] bg-surface-container hover:bg-surface-container-high text-on-surface text-sm font-semibold shadow-xs transition-all flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4 text-primary" />
                <span>Mời bạn</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowAddPlant((v) => !v)}
              className="px-4 py-2.5 rounded-[18px] bg-secondary-container text-on-secondary-container hover:opacity-90 text-sm font-semibold shadow-xs transition-all flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Trồng cây</span>
            </button>

            <Link
              href="/memories/new"
              className="px-5 py-2.5 rounded-[18px] bg-primary text-on-primary text-sm font-semibold shadow-[0_8px_20px_rgba(55,102,56,0.22)] hover:bg-primary-container transition-all flex items-center gap-1.5"
            >
              <Sprout className="w-4 h-4" />
              <span>+ Gieo ký ức mới</span>
            </Link>
          </div>
        </section>

        {/* 2. Hàng thống kê 4 thẻ */}
        <section className="grid grid-cols-1 @min-[30rem]:grid-cols-2 @min-[44rem]:grid-cols-4 gap-4">
          <div className="rounded-[20px] bg-surface-container-lowest p-5 shadow-[0_4px_20px_rgba(45,42,38,0.03)] flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-2xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                <Sprout className="w-5 h-5" />
              </div>
              <span className="text-[11px] text-primary px-2.5 py-0.5 rounded-full bg-primary-fixed/40 font-semibold">
                Gói Free
              </span>
            </div>
            <div className="mt-4">
              <div className="font-display text-3xl font-semibold text-on-surface leading-none">
                {usage.memoriesCount}
              </div>
              <div className="text-xs text-on-surface-variant mt-1.5">
                Hạt giống ký ức đã gieo
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-surface-container-high/50 flex items-center justify-between text-xs text-on-surface-variant">
              <span>Hạn mức Free</span>
              <span className="text-primary font-semibold">
                {usage.memoriesCount}/{usage.limits.MAX_MEMORIES}
              </span>
            </div>
          </div>

          <div className="rounded-[20px] bg-surface-container-lowest p-5 shadow-[0_4px_20px_rgba(45,42,38,0.03)] flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-2xl bg-secondary-container text-on-secondary-container flex items-center justify-center">
                <TreePine className="w-5 h-5" />
              </div>
              <span className="text-[11px] text-secondary px-2.5 py-0.5 rounded-full bg-secondary-fixed/50 font-semibold">
                3 giống cây
              </span>
            </div>
            <div className="mt-4">
              <div className="font-display text-3xl font-semibold text-on-surface leading-none">
                {usage.plantsCount}
              </div>
              <div className="text-xs text-on-surface-variant mt-1.5">
                Cây &amp; khóm hoa trong vườn
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-surface-container-high/50 flex items-center justify-between text-xs text-on-surface-variant">
              <span>Hạn mức Free</span>
              <span className="text-secondary font-semibold">
                {usage.plantsCount}/{usage.limits.MAX_PLANTS} cây
              </span>
            </div>
          </div>

          <div className="rounded-[20px] bg-surface-container-lowest p-5 shadow-[0_4px_20px_rgba(45,42,38,0.03)] flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-2xl bg-tertiary-fixed text-tertiary flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-[11px] text-tertiary px-2.5 py-0.5 rounded-full bg-tertiary-fixed/50 font-semibold">
                Vườn chung
              </span>
            </div>
            <div className="mt-4">
              <div className="font-display text-3xl font-semibold text-on-surface leading-none">
                {usage.sharedGardensCount}
              </div>
              <div className="text-xs text-on-surface-variant mt-1.5">
                Khu vườn chia sẻ bạn bè
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-surface-container-high/50 flex items-center justify-between text-xs text-on-surface-variant">
              <span>Hạn mức Free</span>
              <span className="text-tertiary font-semibold">
                {usage.sharedGardensCount}/{usage.limits.MAX_SHARED_GARDENS} vườn
              </span>
            </div>
          </div>

          <div className="rounded-[20px] bg-surface-container-lowest p-5 shadow-[0_4px_20px_rgba(45,42,38,0.03)] flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-2xl bg-secondary-fixed/70 text-on-secondary-fixed-variant flex items-center justify-center">
                <Music2 className="w-5 h-5" />
              </div>
              <span className="text-[11px] text-on-secondary-container px-2.5 py-0.5 rounded-full bg-secondary-container/60 font-semibold">
                Spotify
              </span>
            </div>
            <div className="mt-4">
              <div className="font-display text-3xl font-semibold text-on-surface leading-none">
                {songsCount}
              </div>
              <div className="text-xs text-on-surface-variant mt-1.5">
                Giai điệu hoài niệm đã gắn
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-surface-container-high/50 flex items-center justify-between text-xs text-on-surface-variant">
              <span>Xem lại theo ngày</span>
              <Link href="/timeline" className="text-primary font-semibold hover:underline">
                Năm xưa →
              </Link>
            </div>
          </div>
        </section>

        {/* Inline Forms (Add Plant / Invite Member) */}
        {showAddPlant && (
          <form
            onSubmit={handleCreatePlant}
            className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/25 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">
                Trồng một cây mới trong {activeGarden?.name}
              </h2>
              {usage.warnings.plantsLimitReached && (
                <span className="text-xs px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-medium">
                  Đã chạm mốc {usage.limits.MAX_PLANTS} cây của gói Free
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="text"
                required
                placeholder="Ví dụ: Mùa hè năm cuối, Chuyến đi Đà Lạt..."
                value={plantName}
                onChange={(e) => setPlantName(e.target.value)}
                className="md:col-span-2 px-4 py-2.5 rounded-xl bg-surface text-on-surface border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary text-sm"
              />
              <select
                value={plantType}
                onChange={(e) => setPlantType(e.target.value as PlantType)}
                className="px-4 py-2.5 rounded-xl bg-surface text-on-surface border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary text-sm"
              >
                {(Object.keys(PLANT_META) as PlantType[]).map((type) => (
                  <option key={type} value={type}>
                    {PLANT_META[type].emoji} {PLANT_META[type].label}
                  </option>
                ))}
              </select>
            </div>
            {plantError && <p className="text-sm text-error">{plantError}</p>}
            <div className="flex items-center gap-3 justify-end">
              <button
                type="button"
                onClick={() => setShowAddPlant(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-on-surface-variant hover:bg-surface-container-low"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={plantLoading}
                className="px-5 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container disabled:opacity-60"
              >
                {plantLoading ? "Đang trồng..." : "Xác nhận trồng cây"}
              </button>
            </div>
          </form>
        )}

        {showInvite && (
          <form
            onSubmit={handleInviteMember}
            className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/25 flex flex-col gap-3"
          >
            <h2 className="font-display text-xl font-semibold">
              Mời bạn bè / người thương vào vườn chung
            </h2>
            <p className="text-sm text-on-surface-variant">
              Thành viên được mời sẽ xem được các ký ức có chế độ{" "}
              <strong>Bạn bè chung vườn</strong> trong khu vườn này.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                placeholder="Nhập email bạn bè đã đăng ký Memory Garden..."
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-surface text-on-surface border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary text-sm"
              />
              <button
                type="submit"
                disabled={inviteLoading}
                className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container disabled:opacity-60"
              >
                {inviteLoading ? "Đang thêm..." : "Thêm vào vườn"}
              </button>
            </div>
            {inviteMessage && (
              <p className="text-sm font-medium text-primary">
                {inviteMessage}
              </p>
            )}
          </form>
        )}

        {/* 3. Interactive Botanical Garden Canvas */}
        {activeGarden && (
          <section className="relative rounded-[24px] overflow-hidden bg-gradient-to-b from-[#f9f2e3] via-[#f2ece0] to-[#e4edd6] p-6 shadow-[0_8px_32px_rgba(45,42,38,0.06)] flex flex-col justify-between gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setShowLandscape(true)}
                className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-primary px-4 py-2.5 text-left text-on-primary shadow-sm transition-colors hover:bg-primary-container"
              >
                <Sprout aria-hidden="true" className="size-4 shrink-0" />
                <span className="text-sm font-semibold">
                  {activeGarden.name}
                </span>
                <span className="inline-flex items-center gap-1 text-xs">
                  Xem khu vườn <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </span>
              </button>

              {initialGardens.length > 1 && <div role="group" aria-label="Chọn khu vườn" className="flex flex-wrap items-center gap-1.5">
                {initialGardens.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={g.id === activeGarden.id}
                    onClick={() => {
                      setSelectedGardenId(g.id);
                      setSelectedPlantId("all");
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                      g.id === activeGarden.id
                        ? "bg-primary text-on-primary shadow-xs"
                        : "bg-surface/80 text-on-surface-variant hover:bg-surface"
                    }`}
                  >
                    {g.name}
                  </button>
                ))}
              </div>}
            </div>

            {/* Interactive Plant Nodes on Rolling Hills */}
            <div className="relative pt-6 pb-8">
              <div className="grid grid-cols-1 @min-[36rem]:grid-cols-2 @min-[56rem]:grid-cols-3 gap-5 relative z-10">
                {activeGarden.plants.map((plant) => {
                  const meta = PLANT_META[plant.type];
                  const isSelected = selectedPlantId === plant.id;
                  return (
                    <button
                      key={plant.id}
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() => {
                        setSelectedPlantId(plant.id);
                        setGalleryPlantId(plant.id);
                      }}
                      className={`text-left rounded-2xl p-4 transition-all flex items-center gap-4 border backdrop-blur-sm ${
                        isSelected
                          ? "bg-surface-container-lowest border-primary shadow-lg -translate-y-1"
                          : "bg-surface/85 border-outline-variant/20 shadow-sm hover:bg-surface-container-lowest hover:-translate-y-1"
                      }`}
                    >
                      <div
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 ${meta.accentClass}`}
                      >
                        {meta.emoji}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-primary">
                            {meta.label}
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface-container-low text-on-surface-variant font-medium">
                            {plant._count.memories} ký ức
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-semibold text-on-surface truncate mt-0.5">
                          {plant.name}
                        </h3>
                        <p className="text-xs text-on-surface-variant mt-0.5">
                          {getGrowthLabel(plant._count.memories)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* 4. Memories Grid */}
        <section>
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-2xl font-semibold text-on-surface">
              Những hạt giống đã gieo ({filteredMemories.length})
            </h2>
            {selectedPlantId !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedPlantId("all")}
                className="text-sm font-semibold text-primary hover:underline"
              >
                Xem tất cả cây
              </button>
            )}
          </div>

          {filteredMemories.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl p-10 text-center flex flex-col items-center gap-3">
              <span className="text-4xl">🌱</span>
              <h3 className="font-display text-xl font-semibold">
                Chưa có ký ức nào ở luống cây này
              </h3>
              <p className="text-sm text-on-surface-variant max-w-md">
                Hãy gieo hạt giống đầu tiên bằng một tấm ảnh, bài hát yêu thích
                và vài dòng kể lại ngày hôm ấy nhé.
              </p>
              <Link
                href="/memories/new"
                className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
              >
                <Plus className="w-4 h-4" />
                Gieo hạt ký ức mới
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 @min-[30rem]:grid-cols-2 @min-[52rem]:grid-cols-3 gap-6">
              {filteredMemories.map((memory) => (
                <MemoryCard key={memory.id} memory={memory} />
              ))}
            </div>
          )}
        </section>
        {activeGarden && showLandscape && (
          <GardenLandscape
            key={`landscape-${activeGarden.id}`}
            garden={activeGarden}
            memoryCount={gardenMemories.length}
            onClose={() => setShowLandscape(false)}
            onOpenMemories={setGalleryPlantId}
          />
        )}
        {activeGarden && galleryPlantId !== null && (
          <GardenMemoryGallery
            key={`gallery-${activeGarden.id}`}
            garden={activeGarden}
            memories={gardenMemories}
            initialPlantId={galleryPlantId}
            onClose={() => setGalleryPlantId(null)}
          />
        )}
      </div>
    </div>
  );
}
