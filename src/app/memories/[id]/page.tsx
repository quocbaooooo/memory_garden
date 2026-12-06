import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Film, Lock, MapPin, Users } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildMemoryVisibilityWhere } from "@/lib/privacy";
import { MOOD_META, PLANT_META, PRIVACY_META, formatViDate } from "@/components/labels";
import { MemoryMediaGallery } from "@/components/MemoryMediaGallery";
import { MusicPlayer } from "@/components/MusicPlayer";
import { MemoryDetailActions } from "@/components/MemoryDetailActions";
import { TimeCapsuleLock } from "@/components/TimeCapsuleLock";
import { formatUnlockDate, isMemoryLocked } from "@/lib/time-capsule";

export const dynamic = "force-dynamic";

export default async function MemoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  const viewerId = session?.user?.id ?? null;

  const memory = await prisma.memory.findFirst({
    where: {
      id,
      ...buildMemoryVisibilityWhere(viewerId),
    },
    include: {
      user: { select: { id: true, displayName: true, avatarUrl: true } },
      plant: { select: { id: true, name: true, type: true } },
      media: { orderBy: { sortOrder: "asc" } },
      songs: true,
      films: true,
      people: true,
      comments: {
        orderBy: { createdAt: "asc" },
        include: {
          user: { select: { id: true, displayName: true, avatarUrl: true } },
        },
      },
      reactions: {
        select: { emoji: true, userId: true },
      },
    },
  });

  if (!memory) {
    notFound();
  }

  const moodInfo = MOOD_META[memory.mood];
  const plantInfo = PLANT_META[memory.plant.type];
  const privacyInfo = PRIVACY_META[memory.privacy];
  const isOwner = Boolean(viewerId && viewerId === memory.userId);
  const canManage = isOwner || session?.user?.role === "ADMIN";
  const locked = isMemoryLocked(memory.unlockAt);
  const availablePlants = !locked && canManage && viewerId
    ? await prisma.plant.findMany({
        where: session?.user?.role === "ADMIN"
          ? undefined
          : {
              garden: { OR: [{ userId: viewerId }, { members: { some: { userId: viewerId } } }] },
            },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          type: true,
          garden: { select: { name: true } },
        },
      })
    : [];
  const hasAttachments = memory.songs.length > 0 || memory.films.length > 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
      {/* Top Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={viewerId ? "/garden" : "/explore"}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container hover:bg-surface-container-high transition-colors text-on-surface text-sm font-semibold shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại Vườn của tôi</span>
          </Link>

          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-tertiary-fixed/70 text-on-tertiary-fixed text-xs font-semibold">
            <Lock className="w-3.5 h-3.5" />
            {privacyInfo.label}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold ${plantInfo.accentClass}`}
          >
            {plantInfo.emoji} {memory.plant.name}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {memory.unlockAt && !locked && (
            <span className="rounded-full bg-amber-100 px-3.5 py-1.5 text-xs font-semibold text-amber-900">
              🎉 Hộp Thời Gian đã nở hoa ({formatUnlockDate(memory.unlockAt)})
            </span>
          )}
          <span
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${moodInfo.badgeClass}`}
          >
            {moodInfo.emoji} {moodInfo.label}
          </span>
        </div>
      </section>

      {locked && memory.unlockAt ? (
        <TimeCapsuleLock
          title={memory.title}
          unlockAt={memory.unlockAt.toISOString()}
          plantName={memory.plant.name}
          plantEmoji={plantInfo.emoji}
          authorName={memory.user.displayName}
        />
      ) : (
        <>
          {memory.media.length > 0 && <MemoryMediaGallery key={memory.id} media={memory.media} title={memory.title} />}

      {/* Story & Side Cards */}
      <div className={hasAttachments ? "grid grid-cols-1 items-start gap-6 lg:grid-cols-12" : undefined}>
        <article className={`flex min-w-0 flex-col gap-6 rounded-3xl border border-outline-variant/20 bg-surface-container-lowest p-5 shadow-sm sm:p-8 ${hasAttachments ? "lg:col-span-8" : ""}`}>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-medium text-primary">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {formatViDate(memory.memoryDate)}
              </span>
              {memory.location && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" />
                    {memory.location}
                  </span>
                </>
              )}
              <span>•</span>
              <span className="text-on-surface-variant">
                Gieo bởi {memory.user.displayName}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface leading-tight">
              {memory.title}
            </h1>
          </div>

          <div className="max-w-prose whitespace-pre-line break-words text-base leading-relaxed text-on-surface">
            {memory.story}
          </div>

          {memory.people.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant">
                <Users className="w-4 h-4 text-primary" />
                Đi cùng:
              </span>
              {memory.people.map((p) => (
                <span
                  key={p.id}
                  className="px-3 py-1 rounded-full bg-surface-container-low text-xs font-medium text-on-surface"
                >
                  {p.name}
                </span>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-outline-variant/25">
            <MemoryDetailActions
              memoryId={memory.id}
              isOwner={canManage}
              isLoggedIn={Boolean(viewerId)}
              initialReactions={memory.reactions}
              currentUserId={viewerId}
              editableMemory={
                canManage
                  ? {
                      title: memory.title,
                      story: memory.story,
                      memoryDate: memory.memoryDate.toISOString().slice(0, 10),
                      location: memory.location ?? "",
                      mood: memory.mood,
                      privacy: memory.privacy,
                      plantId: memory.plantId,
                      media: memory.media.map((m) => ({
                        fileUrl: m.fileUrl,
                        fileType: m.fileType,
                      })),
                    }
                  : undefined
              }
              availablePlants={availablePlants.map((p) => ({
                id: p.id,
                name: p.name,
                type: p.type,
                gardenName: p.garden.name,
              }))}
            />
          </div>

          {memory.comments.length > 0 && (
            <div className="flex flex-col gap-3 pt-2">
              <h3 className="text-sm font-semibold text-on-surface">
                Lời nhắn ({memory.comments.length})
              </h3>
              <div className="flex flex-col gap-2.5">
                {memory.comments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl bg-surface-container-low px-4 py-3 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-on-surface">
                        {c.user.displayName}
                      </span>
                      <span className="text-xs text-on-surface-variant">
                        {formatViDate(c.createdAt)}
                      </span>
                    </div>
                    <p className="text-on-surface-variant">{c.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>

        {/* Right Column: Spotify & Nguồn C */}
        {hasAttachments && <aside className="flex min-w-0 flex-col gap-6 lg:col-span-4">
          {memory.songs.length > 0 && (
            <div className="flex flex-col gap-3">
              <h2 className="font-display text-xl font-semibold text-on-surface">
                Giai điệu của ngày hôm ấy
              </h2>
              {memory.songs.map((song) => (
                <MusicPlayer
                  key={song.id}
                  spotifyId={song.spotifyId}
                  title={song.title}
                  artist={song.artist}
                  coverUrl={song.coverUrl}
                />
              ))}
            </div>
          )}

          {memory.films.length > 0 && (
            <div className="bg-surface-container-lowest rounded-3xl p-5 shadow-sm border border-outline-variant/20 flex flex-col gap-3">
              <h2 className="font-display text-xl font-semibold text-on-surface">
                Bộ phim gắn với ký ức
              </h2>
              {memory.films.map((film) => (
                <div
                  key={film.id}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-surface-container-low"
                >
                  {film.posterUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={film.posterUrl}
                      alt={film.title}
                      className="w-12 h-16 rounded-xl object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-16 rounded-xl bg-secondary-container flex items-center justify-center shrink-0 text-on-secondary-container">
                      <Film className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-on-surface truncate">
                      {film.title}
                    </p>
                    {film.year && (
                      <p className="text-xs text-on-surface-variant">
                        Năm phát hành: {film.year}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>}
      </div>
        </>
      )}
    </div>
  );
}
