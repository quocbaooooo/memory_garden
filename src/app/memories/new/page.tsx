import { redirect } from "next/navigation";
import { Sprout } from "lucide-react";
import { auth, ensureUserDefaultGarden } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CreateMemoryForm } from "@/components/CreateMemoryForm";

export const dynamic = "force-dynamic";

export default async function NewMemoryPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  await ensureUserDefaultGarden(userId);

  const gardens = await prisma.garden.findMany({
    where: {
      OR: [{ userId }, { members: { some: { userId } } }],
    },
    include: {
      plants: { orderBy: { createdAt: "asc" } },
    },
  });

  const plants = gardens.flatMap((g) =>
    g.plants.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      gardenName: g.name,
    }))
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed/60 text-on-primary-fixed text-xs font-semibold mb-3">
          <Sprout className="w-3.5 h-3.5" />
          Gieo hạt ký ức mới
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
          Lưu giữ khoảnh khắc hôm nay
        </h1>
        <p className="text-on-surface-variant mt-2">
          Thêm ảnh, gắn bài hát Spotify, bộ phim TMDB và viết lại câu chuyện để
          năm sau quay lại vườn vẫn nở hoa.
        </p>
      </div>

      <CreateMemoryForm plants={plants} />
    </div>
  );
}
