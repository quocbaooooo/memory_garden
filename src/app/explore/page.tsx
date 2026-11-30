import Link from "next/link";
import type { Mood } from "@prisma/client";
import { Flower2, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { MOOD_META } from "@/components/labels";
import { MemoryCard } from "@/components/MemoryCard";

export const dynamic = "force-dynamic";

const VALID_MOODS: Mood[] = ["VUI", "NHO", "BINH_YEN", "TU_HAO", "BUON_NHE"];

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ mood?: string; q?: string }>;
}) {
  const { mood, q } = await searchParams;
  const activeMood =
    mood && VALID_MOODS.includes(mood as Mood) ? (mood as Mood) : undefined;
  const query = q?.trim() || undefined;

  // PUBLIC only — safe for unauthenticated visitors per privacy spec
  const memories = await prisma.memory.findMany({
    where: {
      privacy: "PUBLIC",
      ...(activeMood ? { mood: activeMood } : {}),
      ...(query
        ? {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { story: { contains: query, mode: "insensitive" } },
              { location: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 48,
    include: {
      user: { select: { id: true, displayName: true, avatarUrl: true } },
      plant: { select: { id: true, name: true, type: true } },
      media: { orderBy: { sortOrder: "asc" } },
      songs: true,
      films: true,
      _count: { select: { comments: true, reactions: true } },
    },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-10 flex flex-col gap-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed/60 text-on-primary-fixed text-xs font-semibold mb-3">
            <Flower2 className="w-3.5 h-3.5" />
            Khu vườn cộng đồng
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
            Khám phá những khu vườn công khai
          </h1>
          <p className="text-on-surface-variant mt-2 max-w-2xl">
            Ghé thăm những mảnh ký ức dịu dàng được chia sẻ công khai từ cộng
            đồng Gen Z Việt.
          </p>
        </div>

        <form action="/explore" method="GET" className="flex gap-2 w-full md:w-80">
          {activeMood && <input type="hidden" name="mood" value={activeMood} />}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="q"
              defaultValue={query ?? ""}
              placeholder="Tìm địa điểm, câu chuyện..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
          >
            Tìm
          </button>
        </form>
      </div>

      {/* Mood filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={query ? `/explore?q=${encodeURIComponent(query)}` : "/explore"}
          className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
            !activeMood
              ? "bg-primary text-on-primary"
              : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
          }`}
        >
          Tất cả
        </Link>
        {VALID_MOODS.map((m) => (
          <Link
            key={m}
            href={`/explore?mood=${m}${
              query ? `&q=${encodeURIComponent(query)}` : ""
            }`}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
              activeMood === m
                ? "bg-primary text-on-primary"
                : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
            }`}
          >
            {MOOD_META[m].emoji} {MOOD_META[m].label}
          </Link>
        ))}
      </div>

      {memories.length === 0 ? (
        <div className="bg-surface-container-low rounded-2xl p-12 text-center flex flex-col items-center gap-3">
          <span className="text-4xl">🌿</span>
          <h2 className="font-display text-xl font-semibold">
            Chưa có ký ức công khai nào phù hợp
          </h2>
          <p className="text-sm text-on-surface-variant max-w-md">
            Hãy là người đầu tiên chia sẻ một hạt giống ký ức công khai cho cộng
            đồng cùng ngắm nhìn nhé.
          </p>
          <Link
            href="/memories/new"
            className="mt-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
          >
            Gieo hạt ký ức
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {memories.map((memory) => (
            <MemoryCard key={memory.id} memory={memory} />
          ))}
        </div>
      )}
    </div>
  );
}
