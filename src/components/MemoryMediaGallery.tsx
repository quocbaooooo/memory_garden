"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Pause,
  Play,
  Presentation,
  Sparkles,
} from "lucide-react";

type Media = { id: string; fileType: string; fileUrl: string };

const layouts = [
  { id: "scrapbook", label: "Bộ dán", icon: Sparkles, minItems: 1 },
  { id: "collage", label: "Bento", icon: LayoutGrid, minItems: 2 },
  { id: "slideshow", label: "Trình chiếu", icon: Presentation, minItems: 1 },
] as const;

type LayoutId = (typeof layouts)[number]["id"];
type ScrapbookStyleId = "polaroid" | "film" | "postage" | "corkboard";

const SCRAPBOOK_STYLES: Array<{ id: ScrapbookStyleId; label: string; emoji: string }> = [
  { id: "polaroid", label: "Polaroid", emoji: "📸" },
  { id: "film", label: "Cuộn phim", emoji: "🎞️" },
  { id: "postage", label: "Tem thư", emoji: "✉️" },
  { id: "corkboard", label: "Bảng ghim", emoji: "📌" },
];

const PIN_COLORS = [
  "bg-rose-500",
  "bg-sky-500",
  "bg-amber-500",
  "bg-emerald-500",
];

const STICKER_TILTS = [
  "-rotate-2",
  "rotate-2",
  "-rotate-1",
  "rotate-1",
  "-rotate-3",
  "rotate-2",
];

const TAPE_COLORS = [
  "bg-amber-200/80",
  "bg-emerald-200/80",
  "bg-rose-200/80",
  "bg-sky-200/80",
];

function MediaFrame({ item, label }: { item: Media; label: string }) {
  if (item.fileType === "video") {
    return (
      <video
        src={item.fileUrl}
        aria-label={label}
        controls
        playsInline
        preload="metadata"
        className="relative z-10 size-full object-contain"
      />
    );
  }
  return (
    <>
      {/* Ambient soft-blur backdrop so portrait/square images never have harsh dark bars */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.fileUrl}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full scale-110 object-cover opacity-40 blur-2xl saturate-125"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.fileUrl}
        alt={label}
        className="relative z-10 size-full object-contain drop-shadow-sm"
      />
    </>
  );
}

function MediaThumbnail({ item, cover = true }: { item: Media; cover?: boolean }) {
  return item.fileType === "video" ? (
    <span aria-hidden="true" className="grid size-full place-items-center bg-surface-container text-primary">
      <Play className="size-6" />
    </span>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={item.fileUrl}
      alt=""
      loading="lazy"
      className={`size-full ${cover ? "object-cover" : "object-contain"}`}
    />
  );
}

export function MemoryMediaGallery({ media, title }: { media: Media[]; title: string }) {
  const headingId = useId();
  const multiple = media.length > 1;
  const [layout, setLayout] = useState<LayoutId>("scrapbook");
  const [scrapbookStyle, setScrapbookStyle] = useState<ScrapbookStyleId>("polaroid");
  const [filmPlaying, setFilmPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const filmTrackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!filmPlaying || layout !== "scrapbook" || scrapbookStyle !== "film") return;
    let frameId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const el = filmTrackRef.current;
      if (el) {
        const dt = Math.min(now - lastTime, 50);
        lastTime = now;
        el.scrollLeft += (dt * 72) / 1000;
        const half = el.scrollWidth / 2;
        if (half > 0 && el.scrollLeft >= half) {
          el.scrollLeft -= half;
        }
      }
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [filmPlaying, layout, scrapbookStyle]);

  function scrollFilm(direction: -1 | 1) {
    const el = filmTrackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 280, behavior: "smooth" });
  }
  const current = media[index] ?? media[0];
  if (!current) return null;

  const availableLayouts = layouts.filter((item) => media.length >= item.minItems);
  const label = (item: Media, position: number) =>
    `${item.fileType === "video" ? "Video" : "Ảnh"} ${position + 1} — ${title}`;

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-3xl border border-outline-variant/20 bg-surface-container-low p-3.5 shadow-xs sm:p-5"
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="flex items-center gap-2 text-sm font-semibold text-on-surface">
          <Camera aria-hidden="true" className="size-4 text-primary" /> Thư viện ký ức
          <span className="text-xs font-medium text-on-surface-variant">
            · {media.length} khoảnh khắc
          </span>
        </h2>
        {availableLayouts.length > 1 && (
          <div
            role="group"
            aria-label="Chọn bố cục hiển thị ảnh"
            className="flex max-w-full flex-wrap gap-1 rounded-xl bg-surface-container p-1"
          >
            {availableLayouts.map(({ id, icon: Icon, label: name }) => (
              <button
                key={id}
                type="button"
                aria-pressed={layout === id}
                onClick={() => setLayout(id)}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-on-surface-variant transition hover:bg-surface aria-pressed:bg-primary aria-pressed:text-on-primary aria-pressed:shadow-2xs"
              >
                <Icon aria-hidden="true" className="size-3.5" /> {name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 1. Bộ dán (nhiều kiểu dán để lựa chọn) */}
      {layout === "scrapbook" && (
        <div
          className={`rounded-2xl border p-4 sm:p-6 transition-colors ${
            scrapbookStyle === "film"
              ? "border-stone-700 bg-gradient-to-b from-stone-900 via-stone-800 to-stone-900 text-stone-100"
              : scrapbookStyle === "corkboard"
                ? "border-amber-300/70 bg-gradient-to-br from-[#edd7b3] via-[#e4c89b] to-[#d9b988]"
                : scrapbookStyle === "postage"
                  ? "border-rose-200/70 bg-gradient-to-br from-[#fdf4f0] via-[#fbf6ee] to-[#f2f6ef]"
                  : "border-amber-200/60 bg-gradient-to-br from-[#fbf5e8] via-[#f8f1e4] to-[#eef4e7]"
          }`}
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`text-xs font-semibold ${
                scrapbookStyle === "film" ? "text-stone-300" : "text-on-surface-variant"
              }`}
            >
              Chọn kiểu dán:
            </span>
            <div
              role="group"
              aria-label="Chọn kiểu bộ dán"
              className={`flex flex-wrap gap-1 rounded-full p-1 ${
                scrapbookStyle === "film"
                  ? "bg-stone-700/80"
                  : "bg-white/80 shadow-2xs ring-1 ring-black/5"
              }`}
            >
              {SCRAPBOOK_STYLES.map((style) => {
                const active = scrapbookStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setScrapbookStyle(style.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? "bg-primary text-on-primary shadow-xs"
                        : scrapbookStyle === "film"
                          ? "text-stone-200 hover:bg-stone-600"
                          : "text-on-surface-variant hover:bg-surface-container-low"
                    }`}
                  >
                    <span aria-hidden="true">{style.emoji}</span>
                    <span>{style.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {scrapbookStyle === "film" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs text-stone-300">
                  KODAK 35MM • {media.length} KHUNG HÌNH
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Cuộn phim sang trái"
                    onClick={() => scrollFilm(-1)}
                    className="grid size-8 place-items-center rounded-lg bg-stone-700/80 text-stone-100 transition hover:bg-stone-600"
                  >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-pressed={filmPlaying}
                    onClick={() => setFilmPlaying(!filmPlaying)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-amber-400/90 px-3 text-xs font-semibold text-stone-950 transition hover:bg-amber-300"
                  >
                    {filmPlaying ? <Pause aria-hidden="true" className="size-3.5" /> : <Play aria-hidden="true" className="size-3.5" />}
                    <span>{filmPlaying ? "Dừng cuộn" : "Chạy ngang"}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Cuộn phim sang phải"
                    onClick={() => scrollFilm(1)}
                    className="grid size-8 place-items-center rounded-lg bg-stone-700/80 text-stone-100 transition hover:bg-stone-600"
                  >
                    <ChevronRight aria-hidden="true" className="size-4" />
                  </button>
                </div>
              </div>

              <div className="relative rounded-xl border-y-8 border-dashed border-stone-600/80 bg-stone-950/60 px-3 py-5">
                <div
                  ref={filmTrackRef}
                  className={`flex gap-4 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                    filmPlaying ? "" : "scroll-smooth"
                  }`}
                >
                  {(filmPlaying ? [...media, ...media] : media).map((item, idx) => {
                    const position = idx % media.length;
                    return (
                      <button
                        key={`${item.id}-${idx}`}
                        type="button"
                        aria-label={`Xem ${label(item, position)}`}
                        onClick={() => {
                          setFilmPlaying(false);
                          setIndex(position);
                          setLayout("slideshow");
                        }}
                        className="group w-56 shrink-0 rounded-lg border border-stone-700 bg-stone-900 p-2 text-left transition hover:-translate-y-0.5 hover:border-amber-400/70 sm:w-64"
                      >
                        <div className="aspect-[4/4] w-full overflow-hidden rounded-sm bg-stone-800">
                          <MediaThumbnail item={item} />
                        </div>
                        <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-amber-300/90">
                          <span>{String(position + 1).padStart(2, "0")}A</span>
                          <span>{item.fileType === "video" ? "REC" : "35MM"}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {media.map((item, position) => {
                const tilt = STICKER_TILTS[position % STICKER_TILTS.length];
                const tape = TAPE_COLORS[position % TAPE_COLORS.length];
                const pin = PIN_COLORS[position % PIN_COLORS.length];
                const openItem = () => {
                  setIndex(position);
                  setLayout("slideshow");
                };

                if (scrapbookStyle === "postage") {
                  return (
                    <li key={item.id} className="flex justify-center">
                      <button
                        type="button"
                        aria-label={`Xem ${label(item, position)}`}
                        onClick={openItem}
                        className={`group relative w-full max-w-[19rem] rounded-xl border-2 border-dashed border-rose-300/80 bg-[#fffdf9] p-3 text-left shadow-md transition duration-200 hover:z-10 hover:rotate-0 hover:-translate-y-1 hover:shadow-xl ${tilt}`}
                      >
                        <div className="mb-2 flex items-center justify-between text-[10px] font-bold tracking-wider text-rose-700/80 uppercase">
                          <span>MEMORY POST</span>
                          <span>#{String(position + 1).padStart(2, "0")}</span>
                        </div>
                        <div className="aspect-[4/4] w-full overflow-hidden rounded-lg bg-surface-container">
                          <MediaThumbnail item={item} />
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-on-surface-variant">
                          <span>{item.fileType === "video" ? "🎬 Kỷ niệm động" : "📮 Bưu ảnh"}</span>
                          <span className="rounded-full border border-rose-200 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                            AIR MAIL
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                }

                if (scrapbookStyle === "corkboard") {
                  return (
                    <li key={item.id} className="flex justify-center">
                      <button
                        type="button"
                        aria-label={`Xem ${label(item, position)}`}
                        onClick={openItem}
                        className={`group relative w-full max-w-[19rem] rounded-xl bg-white p-2.5 pb-4 text-left shadow-[0_14px_26px_rgba(45,30,15,0.22)] transition duration-200 hover:z-10 hover:rotate-0 hover:-translate-y-1 ${tilt}`}
                      >
                        {/* Pushpin */}
                        <span
                          aria-hidden="true"
                          className={`absolute -top-2 left-1/2 size-4 -translate-x-1/2 rounded-full ${pin} ring-2 ring-white shadow-md`}
                        />
                        <div className="aspect-[4/4] w-full overflow-hidden rounded-lg bg-surface-container">
                          <MediaThumbnail item={item} />
                        </div>
                        <div className="mt-2.5 flex items-center justify-between px-1 text-xs text-on-surface-variant">
                          <span className="font-display font-semibold text-on-surface">
                            Ghim #{String(position + 1).padStart(2, "0")}
                          </span>
                          <span>{item.fileType === "video" ? "🎬 Video" : "📌 Ảnh ghim"}</span>
                        </div>
                      </button>
                    </li>
                  );
                }

                // Default: Polaroid
                return (
                  <li key={item.id} className="flex justify-center">
                    <button
                      type="button"
                      aria-label={`Xem ${label(item, position)}`}
                      onClick={openItem}
                      className={`group relative w-full max-w-[19rem] rounded-2xl bg-white p-2.5 pb-4 text-left shadow-[0_10px_24px_rgba(45,42,38,0.10)] ring-1 ring-black/5 transition duration-200 hover:z-10 hover:rotate-0 hover:-translate-y-1 hover:shadow-xl ${tilt}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute -top-2 left-1/2 h-4 w-14 -translate-x-1/2 -rotate-2 rounded-xs ${tape} shadow-2xs`}
                      />
                      <div className="aspect-[4/4] w-full overflow-hidden rounded-xl bg-surface-container">
                        <MediaThumbnail item={item} />
                      </div>
                      <div className="mt-2.5 flex items-center justify-between px-1 text-xs text-on-surface-variant">
                        <span className="font-display font-semibold text-on-surface">
                          Khoảnh khắc #{String(position + 1).padStart(2, "0")}
                        </span>
                        <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px]">
                          {item.fileType === "video" ? "🎬 Video" : "📷 Ảnh"}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* 2. Bento Collage */}
      {layout === "collage" && (
        <ul className="grid auto-rows-[10rem] grid-cols-2 gap-2.5 sm:auto-rows-[13rem] sm:grid-cols-4">
          {media.map((item, position) => {
            const spanClass =
              position === 0
                ? "col-span-2 row-span-2"
                : media.length === 3 && position === 1
                  ? "col-span-2"
                  : media.length === 3 && position === 2
                    ? "col-span-2"
                    : "col-span-1 row-span-1";
            return (
              <li key={item.id} className={`min-w-0 ${spanClass}`}>
                <button
                  type="button"
                  aria-label={`Mở ${label(item, position)}`}
                  onClick={() => {
                    setIndex(position);
                    setLayout("slideshow");
                  }}
                  className="group relative block size-full overflow-hidden rounded-2xl bg-surface-container shadow-2xs transition hover:ring-2 hover:ring-primary"
                >
                  <div className="size-full transition-transform duration-300 group-hover:scale-[1.03]">
                    <MediaThumbnail item={item} />
                  </div>
                  <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                    {position + 1}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* 3. Trình chiếu (với nền mờ ambient thay cho viền tối cứng) */}
      {layout === "slideshow" && (
        <div className="grid min-w-0 gap-3">
          <div className="relative h-[clamp(14rem,48vw,32rem)] overflow-hidden rounded-2xl bg-surface-container-high/70">
            <MediaFrame key={current.id} item={current} label={label(current, index)} />

            {multiple && (
              <>
                <button
                  type="button"
                  aria-label="Khoảnh khắc trước"
                  onClick={() => setIndex((index + media.length - 1) % media.length)}
                  className="absolute left-3 top-1/2 z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-on-surface shadow-md backdrop-blur-xs transition hover:bg-white"
                >
                  <ChevronLeft aria-hidden="true" className="size-5" />
                </button>
                <button
                  type="button"
                  aria-label="Khoảnh khắc tiếp theo"
                  onClick={() => setIndex((index + 1) % media.length)}
                  className="absolute right-3 top-1/2 z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-on-surface shadow-md backdrop-blur-xs transition hover:bg-white"
                >
                  <ChevronRight aria-hidden="true" className="size-5" />
                </button>
              </>
            )}

            {multiple && (
              <span
                aria-live="polite"
                className="absolute bottom-3 right-3 z-20 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold tabular-nums text-white backdrop-blur-xs"
              >
                {index + 1} / {media.length}
              </span>
            )}
          </div>

          {multiple && (
            <ul
              aria-label="Chọn khoảnh khắc"
              className="flex max-w-full justify-center gap-2 overflow-x-auto p-0.5"
            >
              {media.map((item, position) => (
                <li key={item.id} className="shrink-0">
                  <button
                    type="button"
                    aria-label={label(item, position)}
                    aria-pressed={position === index}
                    onClick={() => setIndex(position)}
                    className="block aspect-square w-14 overflow-hidden rounded-xl border-2 border-transparent bg-surface-container transition hover:border-primary/50 aria-pressed:border-primary aria-pressed:shadow-sm"
                  >
                    <MediaThumbnail item={item} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
