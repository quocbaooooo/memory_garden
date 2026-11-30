import Link from "next/link";
import Form from "next/form";
import { Suspense } from "react";
import type { Mood } from "@prisma/client";
import { ArrowRight, Flower2, MessageCircle, Search, Sparkles, Sprout, Sun } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/auth";
import { MOOD_META } from "@/components/labels";
import { MemoryCard } from "@/components/MemoryCard";

export const dynamic = "force-dynamic";

const VALID_MOODS: Mood[] = ["VUI", "NHO", "BINH_YEN", "TU_HAO", "BUON_NHE"];
const memoriesPerPage = 12;

function publicMemories(activeMood: Mood | undefined, query: string | undefined, page: number) {
  // PUBLIC only — safe for unauthenticated visitors per privacy spec
  return prisma.memory.findMany({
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
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * memoriesPerPage,
    take: memoriesPerPage + 1,
    select: {
      id: true,
      title: true,
      story: true,
      memoryDate: true,
      location: true,
      mood: true,
      privacy: true,
      user: { select: { id: true, displayName: true } },
      plant: { select: { id: true, name: true, type: true } },
      media: { orderBy: { sortOrder: "asc" }, take: 1, select: { id: true, fileUrl: true, fileType: true } },
      songs: { take: 1, select: { id: true, title: true, artist: true } },
      films: { take: 1, select: { id: true, title: true, year: true } },
      _count: { select: { comments: true, reactions: true } },
    },
  });
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ mood?: string; q?: string; page?: string }>;
}) {
  const { mood, q, page: rawPage } = await searchParams;
  const activeMood =
    mood && VALID_MOODS.includes(mood as Mood) ? (mood as Mood) : undefined;
  const query = typeof q === "string" ? q.trim() || undefined : undefined;
  const pageNumber = typeof rawPage === "string" ? Number(rawPage) : 1;
  const page = Number.isInteger(pageNumber) && pageNumber > 0 && pageNumber <= 1000 ? pageNumber : 1;

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-10">
      {/* 1. Header & Thanh tìm kiếm mềm mại */}
      <header className="flex flex-col gap-5">
        <div className="flex flex-col gap-2 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary-container/60 text-on-secondary-container text-xs font-semibold">
              <Flower2 className="w-3.5 h-3.5" />
              Không gian lan toả cảm xúc
            </span>
            <span className="text-xs text-outline">
              • Không phán xét • Tự do rung động
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface tracking-tight">
            Dạo bước qua những khu vườn tâm hồn 🌿
          </h1>
          <p className="text-on-surface-variant leading-relaxed">
            Nơi những người trẻ gửi gắm ký ức đẹp nhất vào đất mẹ — từ nắng hạ
            góc phố, mối tình thuở mười tám, đến tách cà phê sáng bình yên.
          </p>
        </div>

        <Form action="/explore" className="relative flex items-center w-full">
          {activeMood && <input type="hidden" name="mood" value={activeMood} />}
          <Search className="w-5 h-5 text-primary absolute left-5 pointer-events-none" />
          <input
            type="text"
            name="q"
            defaultValue={query ?? ""}
            placeholder="Tìm vườn, chủ đề, bài hát, địa điểm hoài niệm..."
            className="w-full bg-surface-container-lowest text-on-surface placeholder:text-outline/70 pl-13 pr-28 py-4 rounded-2xl shadow-[0_4px_24px_rgba(45,42,38,0.05)] focus:outline-none focus:ring-2 focus:ring-primary/25 text-sm sm:text-base"
          />
          <button
            type="submit"
            className="absolute right-3 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs sm:text-sm font-semibold hover:bg-primary-container inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            Tìm
          </button>
        </Form>

        {/* Mood filter pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Link
            href={query ? `/explore?q=${encodeURIComponent(query)}` : "/explore"}
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
              !activeMood
                ? "bg-primary text-on-primary shadow-sm"
                : "bg-surface-container-low text-on-surface hover:bg-secondary-container/40"
            }`}
          >
            🌿 Tất cả
          </Link>
          {VALID_MOODS.map((m) => (
            <Link
              key={m}
              href={`/explore?mood=${m}${
                query ? `&q=${encodeURIComponent(query)}` : ""
              }`}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                activeMood === m
                  ? "bg-primary text-on-primary shadow-sm"
                  : "bg-surface-container-low text-on-surface hover:bg-secondary-container/40"
              }`}
            >
              {MOOD_META[m].emoji} {MOOD_META[m].label}
            </Link>
          ))}
        </div>
      </header>

      <Suspense>
        <DiscussionShortcut />
      </Suspense>

      {/* 2. Featured Banner: Vườn được yêu thích nhất tuần */}
      <FeaturedGarden />

      <Suspense key={JSON.stringify([activeMood, query, page])} fallback={
        <p role="status" className="rounded-2xl bg-surface-container-low p-6 text-sm text-on-surface-variant">Đang tải ký ức công khai…</p>
      }>
        <PublicMemoryGrid mood={activeMood} query={query} page={page} />
      </Suspense>
    </div>
  );
}

async function DiscussionShortcut() {
  if (!(await readSession())?.user?.id) return null;
  return (
    <Link href="/discussions" className="flex items-center gap-3 rounded-2xl border border-primary/20 bg-primary-fixed/25 p-4 hover:bg-primary-fixed/45 sm:gap-4 sm:px-6">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-fixed text-primary">
          <MessageCircle aria-hidden="true" className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-on-surface">Thảo luận phim &amp; nhạc</span>
          <span className="block text-sm text-on-surface-variant">Xem chủ đề đang thịnh hành và chia sẻ cảm nhận.</span>
        </span>
        <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-primary" />
    </Link>
  );
}

function FeaturedGarden() {
  return (
      <section className="relative bg-gradient-to-br from-surface-container via-surface-container-low to-secondary-container/35 rounded-[24px] p-6 sm:p-10 shadow-[0_8px_30px_rgba(45,42,38,0.05)] overflow-hidden">
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-secondary-fixed/40 blur-3xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-12 w-64 h-64 rounded-full bg-primary-fixed/30 blur-2xl pointer-events-none" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-surface-container-lowest/85 text-secondary text-xs font-semibold shadow-sm">
              <Sun className="w-4 h-4 text-secondary" />
              <span>VƯỜN ĐƯỢC YÊU THÍCH NHẤT TUẦN</span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-on-surface">
              Mùa hè 2025 của Hà Nội 🎐
            </h2>
            <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
              Một khu vườn đầy nắng gắt, hoa muồng hoàng yến rực vàng bên hồ Tây
              và những cốc trà đá vỉa hè được gom góp bởi cộng đồng Memory
              Garden.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/memories/new"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold shadow-md hover:bg-primary-container transition-all"
              >
                <Sprout className="w-4 h-4" />
                <span>Gieo ký ức công khai 🌿</span>
              </Link>
              <Link
                href="/garden"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-surface-container-lowest text-on-surface text-sm font-semibold shadow-sm hover:bg-surface-bright transition-all"
              >
                <span>Vào vườn của tôi</span>
              </Link>
            </div>
          </div>

          {/* Polaroid Collage */}
          <div className="lg:col-span-5 relative h-64 sm:h-72 flex items-center justify-center">
            <div className="absolute left-2 sm:left-4 top-4 w-36 sm:w-44 bg-surface-container-lowest p-2 pb-5 rounded-lg shadow-lg -rotate-6">
              <div className="w-full h-28 sm:h-32 rounded overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt="Muồng hoàng yến"
                  className="w-full h-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuAL-oBH9UvL2G3jrszyz2AZMt-J17_J8iyrJsxnruZOIcqLyXb0xMc_5ArNHWGIBf8VHqY3xbQ-Ka5uk6gvEEI9aHSXJVQ8k6frQ4rU2ujAbFiM7ido1Fl_ewi2vgIPaVFwEDE6AAK2XO_9m96n3__WOLRncU7NOumUJE739EkgpktV3iZRStzjmxEUj1JB5IMtkJ4o81-ckCccGQ0yy8TA5ijnZaTBeALtwPjyoe4n"
                />
              </div>
              <p className="text-[11px] text-on-surface-variant text-center mt-2 italic font-display">
                Muồng hoàng yến #06
              </p>
            </div>

            <div className="relative w-40 sm:w-48 bg-surface-container-lowest p-2 pb-5 rounded-lg shadow-xl z-10 rotate-2">
              <div className="w-full h-32 sm:h-36 rounded overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt="Trà đá bờ hồ"
                  className="w-full h-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDwTleZQzTPMSy9dQEkYMJ1FVqPwbQefHBE-oD5TFRLEGwIK2ryZl_pyMPpbkJrCrrH-bkc47YVxWc_BDiTviQFFQCGxiB6YO4K8C_Ocu0Cgfnh2GMb4mQuOI15XMpN6KcDNvicbuQT-ioI-XqEqzTMnC0GG3we7ncnTgDcY4CaAKLZsWOctMTDVEigRqbJKY0ecnlk8HKJBi2v_5fa3sP7eQbGJVDMeaiS9mF-gUn-"
                />
              </div>
              <p className="text-[11px] text-on-surface text-center mt-2 font-medium">
                Trà đá bờ hồ chiều muộn
              </p>
            </div>

            <div className="absolute right-2 sm:right-4 bottom-2 w-36 sm:w-44 bg-surface-container-lowest p-2 pb-5 rounded-lg shadow-lg rotate-6">
              <div className="w-full h-28 sm:h-32 rounded overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt="Hoàng hôn Long Biên"
                  className="w-full h-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBwJeRuzYiZl-UqzmZ7ZYeCkbmmCiFtNTnF2Fva6AHXpR8sDn9wzbH_WPzkBDggPYhSn_LbIvbfhINs3fuJl4edcbmOM4eQyb1tr5mdmgwhOie5_w7dvuVMG_yKMeSv5F5DP1V12L2ifofZA4YbLsHgCKNXC2rQCNsWGQfNG0m4iMfb9N04XJWKk6xrUpb-0NrP0n_3KMLHuFiblT4V_o7psAOnFgIv_TxRfHJS_fjd"
                />
              </div>
              <p className="text-[11px] text-on-surface-variant text-center mt-2 italic font-display">
                Hoàng hôn Long Biên
              </p>
            </div>
          </div>
        </div>
      </section>

  );
}

async function PublicMemoryGrid({ mood, query, page }: { mood?: Mood; query?: string; page: number }) {
  const result = await publicMemories(mood, query, page);
  const memories = result.slice(0, memoriesPerPage);
  const hasMore = result.length > memoriesPerPage && page < 1000;
  function pageLink(target: number) {
    const params = new URLSearchParams();
    if (mood) params.set("mood", mood);
    if (query) params.set("q", query);
    if (target > 1) params.set("page", String(target));
    return `/explore${params.size ? "?" + params.toString() : ""}#ky-uc-cong-khai`;
  }

  return (
      <section id="ky-uc-cong-khai" className="flex scroll-mt-20 flex-col gap-5">
        <div>
          <span className="text-xs text-primary uppercase tracking-wider font-semibold">
            Tản bộ và lắng nghe
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-on-surface mt-1">
            Những mảnh vườn nở hoa hôm nay
          </h2>
        </div>

        {memories.length === 0 ? (
          <div className="bg-surface-container-low rounded-2xl p-12 text-center flex flex-col items-center gap-3">
            <span className="text-4xl">🌿</span>
            <h3 className="font-display text-xl font-semibold">
              Chưa có ký ức công khai nào phù hợp
            </h3>
            <p className="text-sm text-on-surface-variant max-w-md">
              Hãy là người đầu tiên chia sẻ một hạt giống ký ức công khai cho
              cộng đồng cùng ngắm nhìn nhé.
            </p>
            <Link
              href="/memories/new"
              className="mt-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              Gieo hạt ký ức
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {memories.map((memory) => (
              <MemoryCard key={memory.id} memory={memory} imageSizes="(min-width: 1024px) 310px, (min-width: 768px) 340px, calc(100vw - 64px)" />
            ))}
          </div>
        )}
        {(page > 1 || hasMore) && (
          <nav aria-label="Trang ký ức công khai" className="flex items-center justify-end gap-3 text-sm font-semibold text-primary">
            {page > 1 && <Link href={pageLink(page - 1)} className="hover:underline">Trang trước</Link>}
            <span className="text-on-surface-variant">Trang {page}</span>
            {hasMore && <Link href={pageLink(page + 1)} className="hover:underline">Xem thêm</Link>}
          </nav>
        )}
      </section>
  );
}
