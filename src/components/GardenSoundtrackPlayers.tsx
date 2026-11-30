"use client";

import { useEffect, useRef, useState } from "react";
import { SpotifyTrackFrame } from "./MusicPlayer";

type SpotifyController = {
  addListener(event: "ready", listener: () => void): void;
  play(): void;
  destroy(): void;
};
type SpotifyEmbedApi = {
  createController(element: HTMLElement, options: { uri: string; height: number }, callback: (controller: SpotifyController) => void): void;
};

let spotifyApi: Promise<SpotifyEmbedApi> | undefined;
const spotifyPlayerHeight = 80;

function loadSpotifyApi() {
  if (spotifyApi) return spotifyApi;
  const browser = window as Window & { onSpotifyIframeApiReady?: (api: SpotifyEmbedApi) => void };
  spotifyApi = new Promise<SpotifyEmbedApi>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      window.clearTimeout(timeout);
      delete browser.onSpotifyIframeApiReady;
      script.remove();
      reject(new Error("Spotify embed API unavailable"));
    };
    const timeout = window.setTimeout(fail, 6000);
    browser.onSpotifyIframeApiReady = (api) => {
      window.clearTimeout(timeout);
      delete browser.onSpotifyIframeApiReady;
      resolve(api);
    };
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;
    script.onerror = fail;
    document.head.appendChild(script);
  }).catch((error) => {
    spotifyApi = undefined;
    throw error;
  });
  return spotifyApi;
}

export function GardenSpotifyPlayer({ id, title }: { id: string; title: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const host = container.current;
    if (!host) return;
    const target = document.createElement("div");
    host.append(target);
    let disposed = false;
    let controller: SpotifyController | undefined;

    void loadSpotifyApi().then((api) => {
      if (disposed) return;
      api.createController(target, { uri: `spotify:track:${id}`, height: spotifyPlayerHeight }, (embed) => {
        if (disposed) {
          embed.destroy();
          return;
        }
        controller = embed;
        host.querySelector("iframe")?.setAttribute("title", `Spotify — ${title}`);
        embed.addListener("ready", () => {
          if (!disposed) embed.play();
        });
      });
    }).catch(() => {
      if (!disposed) setFallback(true);
    });

    return () => {
      disposed = true;
      controller?.destroy();
      host.replaceChildren();
    };
  }, [id, title]);

  return (
    <>
      <div ref={container} hidden={fallback} style={{ minHeight: spotifyPlayerHeight }} className="overflow-hidden rounded-xl [&_iframe]:block [&_iframe]:w-full" />
      {fallback && <SpotifyTrackFrame spotifyId={id} title={title} height={spotifyPlayerHeight} />}
    </>
  );
}

export function GardenYouTubePlayer({ id }: { id: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [playWhenVisible, setPlayWhenVisible] = useState(false);

  useEffect(() => {
    const host = container.current;
    if (!host) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio > 0.5) {
        setPlayWhenVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.51 });
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={container} className="relative aspect-video min-h-[200px] overflow-hidden rounded-xl bg-inverse-surface">
      {playWhenVisible && (
        <iframe
          title="Nhạc vườn trên YouTube"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute inset-0 size-full border-0"
        />
      )}
    </div>
  );
}
