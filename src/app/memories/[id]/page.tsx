import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Film, Lock, MapPin, Users } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildMemoryVisibilityWhere } from "@/lib/privacy";
import { MOOD_META, PLANT_META, PRIVACY_META, formatViDate } from "@/components/labels";
import { MusicPlayer } from "@/components/MusicPlayer";
import { MemoryDetailActions } from "@/components/MemoryDetailActions";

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

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <Link
          href={viewerId ? "/garden" : "/explore"}
          className="inline-flex items-center gap-2 text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại khu vườn
        </Link>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low text-xs font-medium text-on-surface-variant">
          <Lock className="w-3.5 h-3.5" />
          {privacyInfo.label}
        </span>
      </div>

      {/* Header */}
      <article className="bg-surface-container-lowest rounded-3xl p-6 sm:p-10 shadow-sm border border-outline-variant/20 flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${moodInfo.badgeClass}`}
          >
            {moodInfo.emoji} {moodInfo.label}
          </span>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${plantInfo.accentClass}`}
          >
            {plantInfo.emoji} {memory.plant.name}
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface leading-tight">
          {memory.title}
        </h1>

        <div className="flex flex-wrap items-center gap-4 text-sm text-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-primary" />
            {formatViDate(memory.memoryDate)}
          </span>
          {memory.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-primary" />
              {memory.location}
            </span>
          )}
          <span>•</span>
          <span>Gieo bởi {memory.user.displayName}</span>
        </div>

        {/* Media Gallery */}
        {memory.media.length > 0 && (
          <div
            className={`grid gap-3 ${
              memory.media.length === 1
                ? "grid-cols-1"
                : "grid-cols-1 sm:grid-cols-2"
            }`}
          >
            {memory.media.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl overflow-hidden bg-surface-container-low"
              >
                {m.fileType === "video" ? (
                  <video
                    src={m.fileUrl}
                    controls
                    className="w-full max-h-[480px] object-cover"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={m.fileUrl}
                    alt={memory.title}
                    className="w-full max-h-[520px] object-cover"
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {/* Story */}
        <div className="text-base text-on-surface leading-relaxed whitespace-pre-line">
          {memory.story}
        </div>

        {/* Tagged people */}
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

        {/* Songs (Spotify Embed) */}
        {memory.songs.length > 0 && (
          <div className="flex flex-col gap-3 pt-2">
            <h2 className="font-display text-lg font-semibold text-on-surface">
              Giai điệu của ngày hôm ấy
            </h2>
            <div className="grid grid-cols-1 gap-4">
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
          </div>
        )}

        {/* Films (TMDB) */}
        {memory.films.length > 0 && (
          <div className="flex flex-col gap-3 pt-2">
            <h2 className="font-display text-lg font-semibold text-on-surface">
              Bộ phim gắn với ký ức
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
          </div>
        )}

        <div className="pt-4 border-t border-outline-variant/25">
          <MemoryDetailActions
            memoryId={memory.id}
            isOwner={isOwner}
            isLoggedIn={Boolean(viewerId)}
            initialReactions={memory.reactions}
            currentUserId={viewerId}
          />
        </div>

        {/* Comments */}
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
    </div>
  );
}
