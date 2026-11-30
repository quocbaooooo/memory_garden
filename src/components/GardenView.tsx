"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PlantType } from "@prisma/client";
import { Plus, Sprout, UserPlus, Users } from "lucide-react";
import { PLANT_META } from "./labels";
import { MemoryCard, type MemoryCardItem } from "./MemoryCard";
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
}: GardenViewProps) {
  const router = useRouter();
  const [selectedGardenId, setSelectedGardenId] = useState<string>(
    initialGardens[0]?.id ?? ""
  );
  const [selectedPlantId, setSelectedPlantId] = useState<string>("all");

  // Add plant modal/inline state
  const [showAddPlant, setShowAddPlant] = useState(false);
  const [plantName, setPlantName] = useState("");
  const [plantType, setPlantType] = useState<PlantType>("HUONG_DUONG");
  const [plantLoading, setPlantLoading] = useState(false);
  const [plantError, setPlantError] = useState("");

  // Invite member state
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);

  const activeGarden =
    initialGardens.find((g) => g.id === selectedGardenId) ?? initialGardens[0];

  const filteredMemories = initialMemories.filter((m) => {
    if (!activeGarden) return true;
    const plantIdsInGarden = new Set(activeGarden.plants.map((p) => p.id));
    if (m.plant && !plantIdsInGarden.has(m.plant.id)) return false;
    if (selectedPlantId !== "all" && m.plant?.id !== selectedPlantId) {
      return false;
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
      const data = (await res.json()) as { error?: string; member?: { displayName: string } };
      if (!res.ok) {
        setInviteMessage(data.error ?? "Không thể mời bạn bè.");
      } else {
        setInviteMessage(`Đã thêm ${data.member?.displayName ?? inviteEmail} vào vườn!`);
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-10 flex flex-col gap-10">
      {/* Header & Free tier usage */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed/60 text-on-primary-fixed text-xs font-semibold mb-3">
            <Sprout className="w-3.5 h-3.5" />
            Khu vườn riêng của bạn
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
            {activeGarden?.name ?? "Vườn của tôi"}
          </h1>
          <p className="text-on-surface-variant mt-2 max-w-2xl">
            Mỗi luống cây lưu giữ một chương kỷ niệm. Chạm vào từng cây để lọc ký
            ức, hoặc gieo một hạt giống mới cho ngày hôm nay.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {activeGarden && activeGarden.userId === currentUserId && (
            <button
              type="button"
              onClick={() => setShowInvite((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container-high text-on-surface text-sm font-semibold transition-colors"
            >
              <UserPlus className="w-4 h-4 text-primary" />
              Mời bạn chung vườn
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAddPlant((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-secondary-container text-on-secondary-container hover:opacity-90 text-sm font-semibold transition-opacity"
          >
            <Plus className="w-4 h-4" />
            Trồng cây mới
          </button>
          <Link
            href="/memories/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Gieo hạt ký ức
          </Link>
        </div>
      </div>

      {/* Garden selector & Free tier summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-surface-container-low rounded-2xl p-5">
        <div className="lg:col-span-7 flex flex-wrap items-center gap-2">
          {initialGardens.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setSelectedGardenId(g.id);
                setSelectedPlantId("all");
              }}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 ${
                g.id === activeGarden?.id
                  ? "bg-primary text-on-primary"
                  : "bg-surface text-on-surface-variant hover:bg-surface-container-high"
              }`}
            >
              <span>{g.name}</span>
              {g.members.length > 0 && (
                <span className="inline-flex items-center gap-1 text-xs opacity-80">
                  <Users className="w-3.5 h-3.5" />
                  {g.members.length + 1}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="lg:col-span-5 flex flex-wrap items-center justify-start lg:justify-end gap-4 text-xs text-on-surface-variant">
          <span className="px-3 py-1.5 rounded-full bg-surface">
            Ký ức:{" "}
            <strong className="text-on-surface">
              {usage.memoriesCount}/{usage.limits.MAX_MEMORIES}
            </strong>
          </span>
          <span className="px-3 py-1.5 rounded-full bg-surface">
            Cây:{" "}
            <strong className="text-on-surface">
              {usage.plantsCount}/{usage.limits.MAX_PLANTS}
            </strong>
          </span>
          <span className="px-3 py-1.5 rounded-full bg-surface">
            Vườn chung:{" "}
            <strong className="text-on-surface">
              {usage.sharedGardensCount}/{usage.limits.MAX_SHARED_GARDENS}
            </strong>
          </span>
        </div>
      </div>

      {/* Inline Add Plant Form */}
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
                Bạn đã chạm mốc {usage.limits.MAX_PLANTS} cây của gói Free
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

      {/* Inline Invite Member Form */}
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
            <p className="text-sm font-medium text-primary">{inviteMessage}</p>
          )}
        </form>
      )}

      {/* Plants Grid */}
      {activeGarden && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl font-semibold text-on-surface">
              Các luống cây trong vườn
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {activeGarden.plants.map((plant) => {
              const meta = PLANT_META[plant.type];
              const isSelected = selectedPlantId === plant.id;
              return (
                <button
                  key={plant.id}
                  type="button"
                  onClick={() =>
                    setSelectedPlantId(isSelected ? "all" : plant.id)
                  }
                  className={`text-left rounded-2xl p-5 transition-all flex items-start gap-4 border ${
                    isSelected
                      ? "bg-primary-fixed/35 border-primary shadow-md"
                      : "bg-surface-container-lowest border-outline-variant/20 shadow-sm hover:shadow-md"
                  }`}
                >
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 ${meta.accentClass}`}
                  >
                    {meta.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-primary">
                        {meta.label}
                      </span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-surface-container-low text-on-surface-variant">
                        {plant._count.memories} ký ức
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-on-surface truncate mt-0.5">
                      {plant.name}
                    </h3>
                    <p className="text-xs text-on-surface-variant mt-1">
                      {getGrowthLabel(plant._count.memories)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Memories List */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-2xl font-semibold text-on-surface">
            Những hạt giống đã gieo ({filteredMemories.length})
          </h2>
        </div>

        {filteredMemories.length === 0 ? (
          <div className="bg-surface-container-low rounded-2xl p-10 text-center flex flex-col items-center gap-3">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMemories.map((memory) => (
              <MemoryCard key={memory.id} memory={memory} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
