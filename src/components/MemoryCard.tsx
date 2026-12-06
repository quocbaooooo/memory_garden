import Link from "next/link";
import type { Mood, PlantType, Privacy } from "@prisma/client";
import { Film, Hourglass, Lock, MapPin, MessageCircle, Music2, Sparkles } from "lucide-react";
import { formatCapsuleCountdown, formatUnlockDate, isMemoryLocked } from "@/lib/time-capsule";
import { MOOD_META, PLANT_META, PRIVACY_META, formatViDate } from "./labels";

export interface MemoryCardItem {
  id: string;
  title: string;
  story: string;
  memoryDate: string | Date;
  unlockAt?: string | Date | null;
  location?: string | null;
  mood: Mood;
  privacy: Privacy;
  user?: {
    id: string;
    displayName: string;
    avatarUrl?: string | null;
  };
  plant?: {
    id: string;
    name: string;
    type: PlantType;
  };
  media?: Array<{ id: string; fileUrl: string; fileType: string }>;
  songs?: Array<{ id: string; title: string; artist: string }>;
  films?: Array<{ id: string; tmdbId?: string; title: string; posterUrl?: string | null; year?: number | null }>;
  _count?: { comments: number; reactions: number };
}

function cloudinaryCover(url: string, width: number) {
  return url.replace(
    /^(https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/)(v\d+\/[^?#]+)$/,
    `$1f_auto,q_auto,c_fill,g_auto,w_${width},h_${width * 3 / 4}/$2`,
  );
}

export function MemoryCard({ memory, wide = false, imageSizes }: { memory: MemoryCardItem; wide?: boolean; imageSizes?: string }) {
  const moodInfo = MOOD_META[memory.mood];
  const privacyInfo = PRIVACY_META[memory.privacy];
  const plantInfo = memory.plant ? PLANT_META[memory.plant.type] : null;
  const locked = isMemoryLocked(memory.unlockAt);
  const coverMedia = locked ? undefined : memory.media?.[0];
  const coverUrl = coverMedia?.fileUrl;
  const thumbnail = coverUrl && imageSizes ? cloudinaryCover(coverUrl, 480) : coverUrl;
  const firstSong = locked ? undefined : memory.songs?.[0];
  const firstFilm = locked ? undefined : memory.films?.[0];

  return (
    <Link
      href={`/memories/${memory.id}`}
      className={`group bg-surface-container-lowest rounded-2xl p-4 shadow-[0_8px_24px_rgba(45,42,38,0.05)] hover:shadow-[0_12px_32px_rgba(45,42,38,0.09)] transition-all flex flex-col gap-3.5 border border-outline-variant/15 ${wide ? "sm:flex-row sm:gap-5" : ""}`}
    >
      <div className={`rounded-xl overflow-hidden aspect-[4/3] bg-surface-container-low relative ${wide ? "sm:w-2/5 sm:max-w-64 sm:shrink-0" : ""}`}>
        {coverMedia ? (
          coverMedia.fileType === "video" ? (
            <video
              src={coverMedia.fileUrl}
              className="w-full h-full object-cover"
              muted
              playsInline
              preload="metadata"
            />
          ) : locked && memory.unlockAt ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#fbf4e4] via-[#f6eedb] to-[#e9f1e2] p-6 text-center">
            <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
              <Hourglass className="w-3 h-3" /> {formatCapsuleCountdown(memory.unlockAt)}
            </span>
            <span className="text-4xl mb-1.5">🌱</span>
            <p className="font-display text-sm font-semibold text-on-surface line-clamp-1">
              Hộp Thời Gian đang ủ mầm
            </p>
            <p className="text-[11px] text-on-surface-variant mt-0.5">
              Mở khóa {formatUnlockDate(memory.unlockAt)}
            </p>
          </div>
        ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbnail}
              srcSet={coverUrl && thumbnail !== coverUrl ? [320, 480, 720].map((width) => `${cloudinaryCover(coverUrl, width)} ${width}w`).join(", ") : undefined}
              sizes={imageSizes}
              alt={memory.title}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
            />
          )
        ) : locked && memory.unlockAt ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#fbf4e4] via-[#f6eedb] to-[#e9f1e2] p-6 text-center">
            <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
              <Hourglass className="w-3 h-3" /> {formatCapsuleCountdown(memory.unlockAt)}
            </span>
            <span className="text-4xl mb-1.5">🌱</span>
            <p className="font-display text-sm font-semibold text-on-surface line-clamp-1">
              Hộp Thời Gian đang ủ mầm
            </p>
            <p className="text-[11px] text-on-surface-variant mt-0.5">
              Mở khóa {formatUnlockDate(memory.unlockAt)}
            </p>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-surface-container-low via-secondary-container/30 to-primary-fixed/30 p-6 text-center">
            <span className="text-4xl mb-2">{plantInfo?.emoji ?? "🌱"}</span>
            <p className="font-display text-sm text-on-surface-variant line-clamp-2">
              {memory.title}
            </p>
          </div>
        )}

        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-sm ${moodInfo.badgeClass}`}
          >
            {moodInfo.emoji} {moodInfo.label}
          </span>
        </div>

        {memory.privacy !== "PUBLIC" && (
          <span
            title={privacyInfo.label}
            className="absolute top-3 right-3 px-2 py-1 rounded-full bg-surface/90 text-on-surface-variant text-[11px] font-medium flex items-center gap-1 shadow-sm"
          >
            <Lock className="w-3 h-3" />
            {privacyInfo.label}
          </span>
        )}
      </div>

      <div className={`flex min-w-0 flex-col gap-2 px-1 flex-1 justify-between ${wide ? "sm:py-2" : ""}`}>
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant mb-1.5">
            <span>{formatViDate(memory.memoryDate)}</span>
            {memory.location && (
              <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
                <MapPin className="w-3 h-3 shrink-0 text-primary" />
                <span className="truncate">{memory.location}</span>
              </span>
            )}
          </div>

          <h3 className={`font-display text-lg font-semibold text-on-surface group-hover:text-primary transition-colors ${wide ? "line-clamp-2 sm:text-2xl" : "line-clamp-1"}`}>
            {memory.title}
          </h3>
          <p className={`text-sm text-on-surface-variant mt-1 leading-relaxed ${wide ? "line-clamp-4" : "line-clamp-2"}`}>
            {locked && memory.unlockAt
              ? `Hạt giống đang được niêm phong đến ${formatUnlockDate(memory.unlockAt)}. Hãy quay lại đúng ngày hẹn nhé!`
              : memory.story}
          </p>
        </div>

        <div className="pt-2 border-t border-outline-variant/20 flex flex-col gap-1.5">
          {firstSong && (
            <div className="flex items-center gap-1.5 text-xs font-medium text-on-surface">
              <Music2 className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="truncate">
                {firstSong.title} — {firstSong.artist}
              </span>
            </div>
          )}
          {firstFilm && (
            <div className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
              <Film className="w-3.5 h-3.5 text-secondary shrink-0" />
              <span className="truncate">
                {firstFilm.title}
                {firstFilm.year ? ` (${firstFilm.year})` : ""}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-on-surface-variant pt-1">
            <span className="truncate">
              {plantInfo ? `${plantInfo.emoji} ${memory.plant?.name}` : ""}
              {memory.user ? ` • ${memory.user.displayName}` : ""}
            </span>
            {memory._count && (
              <span className="inline-flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-0.5">
                  <Sparkles className="w-3 h-3 text-primary" />
                  {memory._count.reactions}
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <MessageCircle className="w-3 h-3" />
                  {memory._count.comments}
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
