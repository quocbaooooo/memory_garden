"use client";

import { Music2 } from "lucide-react";

interface MusicPlayerProps {
  spotifyId: string;
  title: string;
  artist: string;
  coverUrl?: string | null;
  compact?: boolean;
}

export function MusicPlayer({
  spotifyId,
  title,
  artist,
  coverUrl,
  compact = false,
}: MusicPlayerProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-2.5 bg-surface-container-low rounded-xl px-3 py-2">
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt={title}
            className="w-8 h-8 rounded-lg object-cover shrink-0"
          />
        ) : (
          <div className="w-8 h-8 rounded-lg bg-secondary-container flex items-center justify-center shrink-0 text-on-secondary-container">
            <Music2 className="w-4 h-4" />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-xs font-semibold text-on-surface truncate">{title}</p>
          <p className="text-[11px] text-on-surface-variant truncate">{artist}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-surface-container-low p-4 shadow-sm flex flex-col gap-3">
      <div className="flex items-center gap-3">
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt={title}
            className="w-12 h-12 rounded-xl object-cover shrink-0 shadow-sm"
          />
        ) : (
          <div className="w-12 h-12 rounded-xl bg-secondary-container flex items-center justify-center shrink-0 text-on-secondary-container">
            <Music2 className="w-6 h-6" />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-on-surface truncate">{title}</p>
          <p className="text-xs text-on-surface-variant truncate">{artist}</p>
        </div>
      </div>
      <SpotifyTrackFrame spotifyId={spotifyId} title={title} />
    </div>
  );
}

export function SpotifyTrackFrame({ spotifyId, title, height = 152 }: { spotifyId: string; title: string; height?: number }) {
  return (
    <iframe
        title={`Spotify player - ${title}`}
        src={`https://open.spotify.com/embed/track/${encodeURIComponent(
          spotifyId
        )}?utm_source=generator&theme=0`}
        width="100%"
        height={height}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
        className="rounded-xl border-0"
    />
  );
}
