import type { Prisma } from "@prisma/client";

export type ThreadMoodKey =
  | "VUI_VE"
  | "BUON_MAN_MAC"
  | "CHILL_DEM"
  | "HAO_HUNG"
  | "XUC_DONG";

export const THREAD_MOODS: Record<
  ThreadMoodKey,
  { label: string; emoji: string; badgeClass: string }
> = {
  VUI_VE: {
    label: "Vui vẻ",
    emoji: "☀️",
    badgeClass: "bg-secondary-container text-on-secondary-container",
  },
  BUON_MAN_MAC: {
    label: "Buồn man mác",
    emoji: "💧",
    badgeClass: "bg-surface-container-high text-on-surface-variant",
  },
  CHILL_DEM: {
    label: "Chill đêm khuya",
    emoji: "🌙",
    badgeClass: "bg-tertiary-fixed text-on-tertiary-fixed",
  },
  HAO_HUNG: {
    label: "Hào hứng",
    emoji: "🔥",
    badgeClass: "bg-secondary-fixed text-on-secondary-fixed",
  },
  XUC_DONG: {
    label: "Xúc động",
    emoji: "🥹",
    badgeClass: "bg-primary-fixed/70 text-on-primary-fixed",
  },
};

export type MemoryPrefillMedia = {
  mediaType: "SONG" | "FILM" | "YOUTUBE";
  mediaRefId: string;
  mediaTitle: string;
  mediaSubtitle: string | null;
  mediaImageUrl: string | null;
  mediaExternalUrl: string;
};

export function buildMemoryPrefillHref(media: MemoryPrefillMedia) {
  const params = new URLSearchParams();
  if (media.mediaType === "FILM") {
    params.set("title", `Kỷ niệm xem ${media.mediaTitle}`);
    params.set("filmId", media.mediaRefId);
    params.set("filmTitle", media.mediaTitle);
    if (media.mediaImageUrl) params.set("filmPoster", media.mediaImageUrl);
  } else if (media.mediaType === "SONG") {
    params.set("title", `Giai điệu ${media.mediaTitle}`);
    if (media.mediaRefId.startsWith("spotify-")) {
      params.set("spotifyId", media.mediaRefId.slice("spotify-".length));
      params.set("songTitle", media.mediaTitle);
      if (media.mediaSubtitle) params.set("songArtist", media.mediaSubtitle);
      if (media.mediaImageUrl) params.set("songCover", media.mediaImageUrl);
    }
  } else {
    params.set("title", `Kỷ niệm cùng ${media.mediaTitle}`);
    params.set("youtubeUrl", media.mediaExternalUrl);
  }
  return `/memories/new?${params.toString()}`;
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = url.searchParams.get("v");
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;

      const parts = url.pathname.split("/").filter(Boolean);
      if (
        (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") &&
        parts[1] &&
        /^[A-Za-z0-9_-]{11}$/.test(parts[1])
      ) {
        return parts[1];
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function buildThreadVisibilityWhere(
  viewerUserId?: string | null
): Prisma.DiscussionThreadWhereInput {
  if (!viewerUserId) {
    return { visibility: "PUBLIC" };
  }

  return {
    OR: [
      { visibility: "PUBLIC" },
      { userId: viewerUserId },
      {
        visibility: "SHARED_GARDEN",
        garden: {
          OR: [
            { userId: viewerUserId },
            { members: { some: { userId: viewerUserId } } },
          ],
        },
      },
    ],
  };
}
