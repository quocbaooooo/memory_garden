"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { LoaderCircle, Pause, Play } from "lucide-react";

type Playback = { id: string; phase: "loading" | "playing" | "error" };

const PreviewContext = createContext<{
  playback: Playback | null;
  toggle: (id: string, url: string) => void;
} | null>(null);

export function TrackPreviewProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const attempt = useRef(0);
  const [playback, setPlayback] = useState<Playback | null>(null);

  function stop() {
    attempt.current += 1;
    audioRef.current?.pause();
    setPlayback(null);
  }

  function toggle(id: string, url: string) {
    const audio = audioRef.current;
    if (!audio) return;
    if (playback?.id === id && playback.phase !== "error") {
      stop();
      return;
    }

    const token = ++attempt.current;
    audio.pause();
    audio.src = url;
    setPlayback({ id, phase: "loading" });
    void audio.play().then(() => {
      if (attempt.current === token) setPlayback({ id, phase: "playing" });
    }).catch(() => {
      if (attempt.current === token) setPlayback({ id, phase: "error" });
    });
  }

  return (
    <PreviewContext.Provider value={{ playback, toggle }}>
      {children}
      <audio
        ref={audioRef}
        preload="none"
        hidden
        onEnded={stop}
        onTimeUpdate={(event) => {
          if (event.currentTarget.currentTime >= 30) stop();
        }}
        onError={() => setPlayback((current) => current && { ...current, phase: "error" })}
      />
    </PreviewContext.Provider>
  );
}

export function TrackPreview({ id, title, url, storeUrl }: { id: string; title: string; url: string; storeUrl: string }) {
  const player = useContext(PreviewContext);
  if (!player) return null;
  const phase = player.playback?.id === id ? player.playback.phase : null;
  const active = phase === "loading" || phase === "playing";
  const Icon = phase === "loading" ? LoaderCircle : active ? Pause : Play;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <button type="button" aria-label={active ? `Dừng nghe thử ${title}` : `Nghe thử ${title}`} aria-pressed={active}
        onClick={() => player.toggle(id, url)}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary-fixed/60 px-3 text-xs font-semibold text-on-primary-fixed-variant hover:bg-primary-fixed aria-pressed:bg-primary aria-pressed:text-on-primary"
      >
        <Icon aria-hidden="true" className={`size-3.5 ${phase === "loading" ? "animate-spin" : ""}`} />
        {active ? "Dừng" : "Nghe thử"}
      </button>
      <a href={storeUrl} target="_blank" rel="noreferrer" className="inline-flex rounded focus-visible:outline-2 focus-visible:outline-primary">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="https://tools.applemediaservices.com/api/badges/listen-on-apple-music/badge/en-us?size=250x83" alt="Listen on Apple Music" width={92} height={30} className="h-auto w-[92px]" loading="lazy" />
      </a>
      {phase === "error" && <p role="status" className="basis-full text-xs text-error">Chưa phát được đoạn nhạc. Hãy thử lại hoặc mở Apple Music.</p>}
    </div>
  );
}
