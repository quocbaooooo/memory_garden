"use client";

import { useId, useState } from "react";
import { Play, X } from "lucide-react";
import { SpotifyTrackFrame } from "./MusicPlayer";

export function DiscussionSpotifyPlayer({ spotifyId, title, inline = false }: { spotifyId: string; title: string; inline?: boolean }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className={inline ? "contents" : undefined}>
      <button type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}
        className={`inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary-fixed/60 px-3 text-xs font-semibold text-on-primary-fixed-variant hover:bg-primary-fixed ${inline ? "justify-self-start sm:col-start-2 sm:row-start-1 sm:justify-self-end" : ""}`}>
        {open ? <X aria-hidden="true" className="size-3.5" /> : <Play aria-hidden="true" className="size-3.5" />}
        <span>{open ? "Đóng trình phát" : "Nghe trên Spotify"}<span className="sr-only"> {title}</span></span>
      </button>
      <div id={panelId} hidden={!open} className={inline ? "col-span-full min-w-0" : "mt-2"}>
        {open && <SpotifyTrackFrame spotifyId={spotifyId} title={title} />}
      </div>
    </div>
  );
}
