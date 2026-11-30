import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarHeart, Plus, Sun } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildMemoryVisibilityWhere } from "@/lib/privacy";
import { MemoryCard } from "@/components/MemoryCard";

export const dynamic = "force-dynamic";

export default async function TimelinePage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  const memories = await prisma.memory.findMany({
    where: {
      AND: [buildMemoryVisibilityWhere(userId), { userId }],
    },
    orderBy: [{ memoryDate: "desc" }],
    include: {
      user: { select: { id: true, displayName: true, avatarUrl: true } },
      plant: { select: { id: true, name: true, type: true } },
      media: { orderBy: { sortOrder: "asc" } },
      songs: true,
      films: true,
      _count: { select: { comments: true, reactions: true } },
    },
  });

  const today = new Date();
  const todayMonth = today.getMonth();
  const todayDate = today.getDate();

  const onThisDay = memories.filter((m) => {
    const d = new Date(m.memoryDate);
    return d.getMonth() === todayMonth && d.getDate() === todayDate;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-10 flex flex-col gap-12">
      {/* On This Day highlight */}
      <section className="rounded-3xl bg-gradient-to-br from-secondary-container/55 via-surface-container-low to-primary-fixed/40 p-8 sm:p-10 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface text-on-secondary-container text-xs font-semibold mb-3">
              <Sun className="w-3.5 h-3.5" />
              Ngày này năm xưa — {todayDate}/{todayMonth + 1}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
              Những ký ức ghé thăm hôm nay
            </h1>
            <p className="text-on-surface-variant mt-2 max-w-2xl">
              Mỗi năm trôi qua, khu vườn lại gửi về những khoảnh khắc trùng ngày
              hôm nay để bạn mỉm cười nhìn lại.
            </p>
          </div>
          <Link
            href="/memories/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container shrink-0 self-start"
          >
            <Plus className="w-4 h-4" />
            Gieo hạt cho hôm nay
          </Link>
        </div>

        {onThisDay.length === 0 ? (
          <div className="bg-surface/80 rounded-2xl p-6 text-center text-sm text-on-surface-variant">
            Hôm nay ({todayDate}/{todayMonth + 1}) chưa có ký ức nào từ các năm
            trước. Hãy gieo một hạt giống ngay hôm nay để năm sau có điều bất
            ngờ nhé!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {onThisDay.map((memory) => (
              <MemoryCard key={memory.id} memory={memory} />
            ))}
          </div>
        )}
      </section>

      {/* Full Timeline */}
      <section className="flex flex-col gap-6">
        <div className="flex items-center gap-2.5">
          <CalendarHeart className="w-6 h-6 text-primary" />
          <h2 className="font-display text-2xl font-semibold text-on-surface">
            Dòng thời gian tất cả ký ức ({memories.length})
          </h2>
        </div>

        {memories.length === 0 ? (
          <div className="bg-surface-container-low rounded-2xl p-10 text-center text-on-surface-variant">
            Bạn chưa gieo ký ức nào trong vườn.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {memories.map((memory) => (
              <MemoryCard key={memory.id} memory={memory} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
