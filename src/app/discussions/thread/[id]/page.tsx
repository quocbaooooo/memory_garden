import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Sprout, User } from "lucide-react";
import { auth } from "@/lib/auth";
import {
  buildMemoryPrefillHref,
  buildThreadVisibilityWhere,
  THREAD_MOODS,
  type ThreadMoodKey,
} from "@/lib/discussion-threads";
import { prisma } from "@/lib/prisma";
import {
  ThreadCommentsSection,
  ThreadMediaHeroCard,
} from "@/components/ThreadDetailClient";

export const dynamic = "force-dynamic";

const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

export default async function DiscussionThreadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, session] = await Promise.all([params, auth()]);
  const viewerId = session?.user?.id;
  if (!viewerId) {
    redirect(`/login?next=${encodeURIComponent(`/discussions/thread/${id}`)}`);
  }

  const thread = await prisma.discussionThread.findFirst({
    where: {
      id,
      ...buildThreadVisibilityWhere(viewerId),
    },
    include: {
      user: { select: { id: true, displayName: true, avatarUrl: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: {
          user: { select: { id: true, displayName: true, avatarUrl: true } },
          likes: { select: { userId: true } },
        },
      },
    },
  });

  if (!thread) {
    notFound();
  }

  const moodInfo =
    THREAD_MOODS[thread.mood as ThreadMoodKey] ?? THREAD_MOODS.VUI_VE;

  const mediaInfo = {
    mediaType: thread.mediaType,
    mediaRefId: thread.mediaRefId,
    mediaTitle: thread.mediaTitle,
    mediaSubtitle: thread.mediaSubtitle,
    mediaImageUrl: thread.mediaImageUrl,
    mediaExternalUrl: thread.mediaExternalUrl,
    mediaPreviewUrl: thread.mediaPreviewUrl,
  };

  const memoryPrefillHref = buildMemoryPrefillHref(mediaInfo);

  const serializedComments = thread.comments.map((c) => ({
    id: c.id,
    parentId: c.parentId,
    content: c.content,
    createdAt: c.createdAt.toISOString(),
    user: c.user,
    likes: c.likes,
  }));

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 sm:px-6 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/discussions"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5B8C5A] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Thảo luận phim &amp; nhạc
        </Link>

        <Link
          href={memoryPrefillHref}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[20px] bg-white border border-[#5B8C5A]/30 text-[#5B8C5A] text-xs sm:text-sm font-semibold hover:bg-[#FDF6EC] shadow-2xs transition-colors"
        >
          <Sprout className="w-4 h-4" />
          Gieo ký ức với nội dung này
        </Link>
      </div>

      {/* Top Media Card */}
      <ThreadMediaHeroCard media={mediaInfo} />

      {/* Topic Story Card */}
      <article className="rounded-[20px] bg-[#FDF6EC] p-6 sm:p-8 shadow-[0_6px_20px_rgba(45,42,38,0.05)] flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#5B8C5A]/15 text-[#5B8C5A] flex items-center justify-center overflow-hidden">
              {thread.user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={thread.user.avatarUrl}
                  alt={thread.user.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-4 h-4" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-[#2D2A26]">
                {thread.user.displayName}
              </p>
              <p className="text-xs text-[#7A736A]">
                {dateFormat.format(thread.createdAt)} ·{" "}
                {thread.visibility === "PUBLIC"
                  ? "🌍 Công khai"
                  : "🌱 Vườn chung của tôi"}
              </p>
            </div>
          </div>

          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${moodInfo.badgeClass}`}
          >
            {moodInfo.emoji} {moodInfo.label}
          </span>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2D2A26]">
          {thread.title}
        </h1>

        <p className="text-sm sm:text-base text-[#2D2A26] leading-relaxed whitespace-pre-line">
          {thread.story}
        </p>
      </article>

      {/* Comments */}
      <ThreadCommentsSection
        threadId={thread.id}
        initialComments={serializedComments}
        currentUserId={viewerId}
      />
    </div>
  );
}
