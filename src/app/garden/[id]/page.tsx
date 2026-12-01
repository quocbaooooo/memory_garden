import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildMemoryVisibilityWhere } from "@/lib/privacy";
import { getGardenCareState } from "@/lib/garden-care";
import { GardenDetail } from "@/components/GardenDetail";

export const dynamic = "force-dynamic";

export default async function GardenDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, session] = await Promise.all([params, auth()]);
  const userId = session?.user?.id;
  const garden = await prisma.garden.findFirst({
    where: { id, OR: [{ isPublic: true }, ...(userId ? [{ userId }, { members: { some: { userId } } }] : [])] },
    include: {
      user: { select: { id: true, displayName: true, avatarUrl: true } },
      plants: { orderBy: { createdAt: "asc" }, include: { _count: { select: { memories: { where: buildMemoryVisibilityWhere(userId) } } } } },
      members: { include: { user: { select: { id: true, displayName: true, avatarUrl: true } } } },
    },
  });
  if (!garden) notFound();
  const [memories, care] = await Promise.all([
    prisma.memory.findMany({
      where: { ...buildMemoryVisibilityWhere(userId), plant: { gardenId: id } },
      orderBy: [{ memoryDate: "desc" }, { createdAt: "desc" }],
      include: { user: { select: { id: true, displayName: true, avatarUrl: true } }, plant: { select: { id: true, name: true, type: true } }, media: { orderBy: { sortOrder: "asc" } }, songs: true, films: true, _count: { select: { comments: true, reactions: true } } },
    }),
    getGardenCareState(id, userId),
  ]);
  return <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6"><Link href="/garden" className="text-sm font-semibold text-primary">← Vườn của tôi</Link><GardenDetail garden={garden} memories={memories} initialCare={care!} currentUserId={userId ?? ""} /></main>;
}
