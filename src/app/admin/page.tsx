import { redirect } from "next/navigation";
import { auth, requireAdminSession } from "@/lib/auth";
import { listPlantSpeciesWithCounts } from "@/lib/plant-species";
import { prisma } from "@/lib/prisma";
import { AdminDashboard, type AdminCommentItem } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  const adminSession = await requireAdminSession();
  if (!adminSession) {
    redirect("/garden");
  }

  const [users, topics, memories, memoryComments, discussionComments, plantSpecies] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        displayName: true,
        role: true,
        isBanned: true,
        createdAt: true,
        _count: { select: { gardens: true, memories: true, comments: true } },
      },
    }),
    prisma.discussionTopic.findMany({
      orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }],
      take: 40,
      select: {
        id: true,
        title: true,
        subtitle: true,
        isPinned: true,
        updatedAt: true,
        _count: { select: { comments: true } },
      },
    }),
    prisma.memory.findMany({
      orderBy: [{ isSample: "desc" }, { createdAt: "desc" }],
      take: 40,
      select: {
        id: true,
        title: true,
        story: true,
        mood: true,
        privacy: true,
        isSample: true,
        createdAt: true,
        user: { select: { displayName: true, email: true } },
        plant: { select: { name: true } },
      },
    }),
    prisma.comment.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        user: { select: { displayName: true, email: true } },
        memory: { select: { id: true, title: true } },
      },
    }),
    prisma.discussionComment.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        user: { select: { displayName: true, email: true } },
        topic: { select: { id: true, title: true } },
      },
    }),
    listPlantSpeciesWithCounts(),
  ]);

  const combinedComments: AdminCommentItem[] = [
    ...memoryComments.map((c) => ({
      id: c.id,
      type: "memory" as const,
      content: c.content,
      createdAt: c.createdAt.toISOString(),
      authorName: c.user.displayName,
      authorEmail: c.user.email,
      targetTitle: c.memory.title,
      targetHref: `/memories/${c.memory.id}`,
    })),
    ...discussionComments.map((c) => ({
      id: c.id,
      type: "discussion" as const,
      content: c.content,
      createdAt: c.createdAt.toISOString(),
      authorName: c.user.displayName,
      authorEmail: c.user.email,
      targetTitle: c.topic.title,
      targetHref: `/discussions/${c.topic.id}`,
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <AdminDashboard
      currentUserId={adminSession.user.id}
      initialUsers={users.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }))}
      initialTopics={topics.map((t) => ({ ...t, updatedAt: t.updatedAt.toISOString() }))}
      initialMemories={memories.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() }))}
      initialComments={combinedComments}
      initialSpecies={plantSpecies}
    />
  );
}
