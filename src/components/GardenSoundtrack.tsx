"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Music2, Settings2, Volume2, VolumeX, X } from "lucide-react";
import { GardenSpotifyPlayer, GardenYouTubePlayer } from "./GardenSoundtrackPlayers";

type SpotifyTrack = { spotifyId: string; title: string };
type Track = { provider: "spotify" | "youtube"; id: string; title: string };

function savedTrack(key: string): Track | null {
  try {
    const track = JSON.parse(localStorage.getItem(key) ?? "null") as Partial<Track & SpotifyTrack> | null;
    if (!track || typeof track.title !== "string") return null;
    const id = track.id ?? track.spotifyId ?? "";
    if (track.provider === "youtube") {
      return /^[\w-]{11}$/.test(id) ? { provider: "youtube", id, title: track.title } : null;
    }
    return /^[A-Za-z0-9]{22}$/.test(id) ? { provider: "spotify", id, title: track.title } : null;
  } catch {
    return null;
  }
}

function youtubeVideoId(link: URL) {
  if (link.protocol !== "https:") return null;
  const [kind, pathId] = link.pathname.split("/").filter(Boolean);
  const id = link.hostname === "youtu.be" ? kind : kind === "watch" ? link.searchParams.get("v") : pathId;
  const standardHost = ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(link.hostname);
  const supportedPath = ["watch", "embed", "shorts", "live"].includes(kind);
  const supportedHost = link.hostname === "youtu.be"
    || (standardHost && supportedPath)
    || (link.hostname === "www.youtube-nocookie.com" && kind === "embed");
  return supportedHost && id && /^[\w-]{11}$/.test(id) ? id : null;
}

function trackKey(track: Track) {
  return track.provider + ":" + track.id;
}

export function GardenSoundtrack({ storageKey, tracks }: { storageKey: string; tracks: SpotifyTrack[] }) {
  const [track, setTrack] = useState(() => savedTrack(storageKey));
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const panelId = useId();
  const settingsButton = useRef<HTMLButtonElement>(null);
  const memoryTracks = tracks.map(({ spotifyId, title }): Track => ({ provider: "spotify", id: spotifyId, title }));
  const options = Array.from(new Map([...memoryTracks, ...(track ? [track] : [])].map((song) => [trackKey(song), song])).values());

  function selectTrack(song: Track | null) {
    setTrack(song);
    setSoundEnabled(true);
    try {
      if (song) localStorage.setItem(storageKey, JSON.stringify(song));
      else localStorage.removeItem(storageKey);
    } catch {
      // Playback still works when this browser blocks local storage.
    }
  }

  async function addTrack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    let link: URL;
    try {
      link = new URL(url.trim());
    } catch {
      setError("Hãy dán link bài hát Spotify hoặc link video YouTube hợp lệ.");
      return;
    }
    const videoId = youtubeVideoId(link);
    if (videoId) {
      selectTrack({ provider: "youtube", id: videoId, title: "Video YouTube" });
      setUrl("");
      return;
    }
    if (link.origin !== "https://open.spotify.com" && link.origin !== "https://spotify.link") {
      setError("Hãy dán link bài hát Spotify hoặc link video YouTube hợp lệ.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/spotify/oembed?" + new URLSearchParams({ url: link.href }));
      const data = await response.json() as { track?: SpotifyTrack; error?: string };
      if (!response.ok || !data.track) {
        setError(data.error ?? "Chưa tải được bài hát.");
        return;
      }
      selectTrack({ provider: "spotify", id: data.track.spotifyId, title: data.track.title });
      setUrl("");
    } catch {
      setError("Không thể kết nối với Spotify. Hãy thử lại sau.");
    } finally {
      setLoading(false);
    }
  }

  const youtube = track?.provider === "youtube" && soundEnabled;
  const settings = (
    <div id={panelId} role="region" aria-label="Cài đặt nhạc vườn"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        setOpen(false);
        settingsButton.current?.focus();
      }}
      className={"space-y-2 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-3 " + (youtube ? "" : "absolute right-0 top-full z-10 mt-2 w-[min(21rem,calc(100vw-5.5rem))] shadow-lg")}>
      {options.length > 0 && (
        <select disabled={loading} aria-label="Chọn nhạc cho khu vườn" value={track ? trackKey(track) : ""}
          onChange={(event) => selectTrack(options.find((song) => trackKey(song) === event.target.value) ?? null)}
          className="min-h-9 w-full rounded-lg border border-outline-variant/40 bg-surface px-2.5 text-sm">
          <option value="">Chọn bài hát</option>
          {options.map((song) => <option key={trackKey(song)} value={trackKey(song)}>{song.title}</option>)}
        </select>
      )}
      <form onSubmit={addTrack} className="flex gap-1.5">
        <input aria-label="Link Spotify hoặc YouTube" type="url" required maxLength={2048} placeholder="Link Spotify hoặc YouTube"
          value={url} onChange={(event) => setUrl(event.target.value)}
          className="min-h-9 min-w-0 flex-1 rounded-lg border border-outline-variant/40 bg-surface px-2.5 text-sm" />
        <button type="submit" disabled={loading} className="rounded-lg bg-primary px-2.5 text-xs font-semibold text-on-primary disabled:opacity-60">
          {loading ? "Đang thêm…" : "Thêm"}
        </button>
      </form>
      {error && <p role="alert" className="text-xs text-error">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
        <p className="text-on-surface-variant">Lưu trên trình duyệt này</p>
        {track && (
          <button type="button" disabled={loading} onClick={() => selectTrack(null)}
            className="inline-flex min-h-7 items-center gap-1 font-semibold text-on-surface-variant hover:text-error">
            <X aria-hidden="true" className="size-3.5" /> Bỏ nhạc
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <div data-soundtrack-controls className="relative col-start-2 row-start-1 flex min-w-0 items-center gap-1 rounded-full bg-surface-container-low p-1 text-xs text-primary">
        {track && (
          <>
            <span title={track.title} className="hidden max-w-36 truncate ps-2 font-semibold sm:block">{track.title}</span>
            <button type="button" aria-label={soundEnabled ? "Tắt nhạc" : "Bật nhạc"} title={soundEnabled ? "Tắt nhạc" : "Bật nhạc"}
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-primary-fixed">
              {soundEnabled ? <Volume2 aria-hidden="true" className="size-4" /> : <VolumeX aria-hidden="true" className="size-4" />}
            </button>
          </>
        )}
        <button ref={settingsButton} type="button" aria-label="Nhạc vườn" title="Cài đặt nhạc vườn" aria-expanded={open}
          aria-controls={open ? panelId : undefined} onClick={() => setOpen(!open)}
          className={"inline-flex min-h-8 shrink-0 items-center justify-center gap-1.5 rounded-full font-semibold hover:bg-primary-fixed aria-expanded:bg-primary-fixed " + (track ? "size-8" : "px-2.5")}>
          {track ? <Settings2 aria-hidden="true" className="size-4" /> : <><Music2 aria-hidden="true" className="size-4" /> Nhạc vườn</>}
        </button>
        {open && !youtube && settings}
      </div>

      {track && soundEnabled && (
        <div data-spotify-player={youtube ? undefined : true}
          className={"col-span-full grid min-w-0 items-start gap-2 " + (youtube && open ? "sm:grid-cols-2" : "")}>
          <div className={"w-full " + (youtube ? "max-w-sm" : "max-w-md sm:ms-auto")}>
            {youtube
              ? <GardenYouTubePlayer key={track.id} id={track.id} />
              : <GardenSpotifyPlayer key={track.id} id={track.id} title={track.title} />}
          </div>
          {open && youtube && settings}
        </div>
      )}
    </>
  );
}
