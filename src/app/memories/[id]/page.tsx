import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Camera, Film, Lock, MapPin, Users } from "lucide-react";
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
  const mainMedia = memory.media[0];
  const secondaryMedia = memory.media.slice(1, 5);
  const extraMedia = memory.media.slice(5);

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

        <span
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${moodInfo.badgeClass}`}
        >
          {moodInfo.emoji} {moodInfo.label}
        </span>
      </section>

      {/* Hero Cinematic Film Gallery */}
      {mainMedia && (
        <section className="bg-surface-container-low rounded-3xl p-4 sm:p-6 shadow-[0_8px_30px_rgba(45,42,38,0.06)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-on-surface-variant text-xs font-semibold tracking-wider uppercase">
              <Camera className="w-4 h-4 text-primary" />
              <span>
                Thư viện ký ức • {memory.media.length} khoảnh khắc
              </span>
            </div>
            <span className="text-xs px-3 py-0.5 rounded-full bg-surface-container text-on-surface-variant">
              35mm Warm Film
            </span>
          </div>

          <div
            className={`grid grid-cols-1 ${
              secondaryMedia.length > 0 ? "lg:grid-cols-12" : ""
            } gap-4 items-center`}
          >
            <div
              className={`${
                secondaryMedia.length > 0 ? "lg:col-span-8" : ""
              } rounded-2xl overflow-hidden bg-surface-container-high shadow-md aspect-[16/10]`}
            >
              {mainMedia.fileType === "video" ? (
                <video
                  src={mainMedia.fileUrl}
                  controls
                  className="w-full h-full object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={mainMedia.fileUrl}
                  alt={memory.title}
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            {secondaryMedia.length > 0 && (
              <div className="lg:col-span-4 grid grid-cols-2 gap-3">
                {secondaryMedia.map((m, idx) => (
                  <div
                    key={m.id}
                    className={`bg-surface-container-lowest p-1.5 pb-3 rounded-xl shadow-sm ${
                      idx % 2 === 0 ? "-rotate-1" : "rotate-1"
                    } hover:rotate-0 transition-transform`}
                  >
                    <div className="aspect-square rounded-lg overflow-hidden bg-surface-container">
                      {m.fileType === "video" ? (
                        <video
                          src={m.fileUrl}
                          controls
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={m.fileUrl}
                          alt={`${memory.title} ${idx + 2}`}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <p className="text-[11px] text-on-surface-variant text-center mt-1.5">
                      Tấm phim #{idx + 2}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {extraMedia.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              {extraMedia.map((m, idx) => (
                <div
                  key={m.id}
                  className="rounded-xl overflow-hidden aspect-square bg-surface-container-lowest"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={m.fileUrl}
                    alt={`${memory.title} ${idx + 6}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Story & Side Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <article className="lg:col-span-8 bg-surface-container-lowest rounded-3xl p-6 sm:p-9 shadow-sm border border-outline-variant/20 flex flex-col gap-6">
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

          <div className="text-base text-on-surface leading-relaxed whitespace-pre-line">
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
              isOwner={isOwner}
              isLoggedIn={Boolean(viewerId)}
              initialReactions={memory.reactions}
              currentUserId={viewerId}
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
        <aside className="lg:col-span-4 flex flex-col gap-6">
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
        </aside>
      </div>
    </div>
  );
}
