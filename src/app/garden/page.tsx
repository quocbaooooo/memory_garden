import { redirect } from "next/navigation";
import { auth, ensureUserDefaultGarden } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserFreeTierUsage } from "@/lib/limits";
import { buildMemoryVisibilityWhere } from "@/lib/privacy";
import { GardenView } from "@/components/GardenView";

export const dynamic = "force-dynamic";

export default async function GardenPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  const readGardens = () => prisma.garden.findMany({
      where: {
        OR: [{ userId }, { members: { some: { userId } } }],
      },
      orderBy: { createdAt: "asc" },
      include: {
        plants: {
          orderBy: { createdAt: "asc" },
          include: {
            _count: {
              select: {
                memories: {
                  where: buildMemoryVisibilityWhere(userId),
                },
              },
            },
          },
        },
        members: {
          include: {
            user: {
              select: { id: true, displayName: true, email: true },
            },
          },
        },
      },
    });

  const [initialGardens, memories, initialUsage] = await Promise.all([
    readGardens(),
    prisma.memory.findMany({
      where: {
        AND: [
          buildMemoryVisibilityWhere(userId),
          {
            OR: [
              { userId },
              {
                privacy: "FRIENDS",
                plant: {
                  garden: {
                    OR: [
                      { userId },
                      { members: { some: { userId } } },
                    ],
                  },
                },
              },
            ],
          },
        ],
      },
      orderBy: [{ memoryDate: "desc" }, { createdAt: "desc" }],
      include: {
        user: { select: { id: true, displayName: true, avatarUrl: true } },
        plant: { select: { id: true, name: true, type: true } },
        media: { orderBy: { sortOrder: "asc" } },
        songs: true,
        films: true,
        _count: { select: { comments: true, reactions: true } },
      },
    }),
    getUserFreeTierUsage(userId),
  ]);

  const [gardens, usage] = initialGardens.some((garden) => garden.userId === userId)
    ? [initialGardens, initialUsage]
    : await ensureUserDefaultGarden(userId).then(() => Promise.all([readGardens(), getUserFreeTierUsage(userId)]));

  return (
    <GardenView
      initialGardens={gardens}
      initialMemories={memories}
      usage={usage}
      currentUserId={userId}
      userName={session.user.name ?? session.user.email}
    />
  );
}
