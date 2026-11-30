"use client";

import { useId, useState } from "react";
import { Camera, ChevronLeft, ChevronRight, Grid2X2, Images, Play, Presentation } from "lucide-react";

type Media = { id: string; fileType: string; fileUrl: string };

const layouts = [
  { id: "featured", label: "Ảnh lớn", icon: Images },
  { id: "grid", label: "Lưới", icon: Grid2X2 },
  { id: "slideshow", label: "Trình chiếu", icon: Presentation },
] as const;

function MediaFrame({ item, label }: { item: Media; label: string }) {
  return item.fileType === "video" ? (
    <video src={item.fileUrl} aria-label={label} controls playsInline preload="metadata" className="size-full object-contain" />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={item.fileUrl} alt={label} className="size-full object-contain" />
  );
}

function MediaThumbnail({ item }: { item: Media }) {
  return item.fileType === "video" ? (
    <span aria-hidden="true" className="grid size-full place-items-center text-primary"><Play className="size-5" /></span>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={item.fileUrl} alt="" loading="lazy" className="size-full object-cover" />
  );
}

export function MemoryMediaGallery({ media, title }: { media: Media[]; title: string }) {
  const headingId = useId();
  const [layout, setLayout] = useState<(typeof layouts)[number]["id"]>("featured");
  const [index, setIndex] = useState(0);
  const current = media[index] ?? media[0];
  if (!current) return null;
  const multiple = media.length > 1;
  const label = (item: Media, position: number) => `${item.fileType === "video" ? "Video" : "Ảnh"} ${position + 1} — ${title}`;
  const navigationButton = "grid size-10 place-items-center rounded-xl bg-surface-container-lowest text-primary hover:bg-primary-fixed";

  return (
    <section aria-labelledby={headingId} className="rounded-3xl bg-surface-container-low p-3.5 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="flex items-center gap-2 text-sm font-semibold text-on-surface">
          <Camera aria-hidden="true" className="size-4 text-primary" /> Thư viện ký ức
          <span className="text-xs font-medium text-on-surface-variant">· {media.length} khoảnh khắc</span>
        </h2>
        {multiple && (
          <div role="group" aria-label="Kiểu hiển thị ảnh" className="flex max-w-full flex-wrap gap-1 rounded-xl bg-surface-container p-1">
            {layouts.map(({ id, icon: Icon, label: name }) => (
              <button key={id} type="button" aria-pressed={layout === id} onClick={() => setLayout(id)}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-on-surface-variant hover:bg-surface aria-pressed:bg-primary aria-pressed:text-on-primary">
                <Icon aria-hidden="true" className="size-3.5" /> {name}
              </button>
            ))}
          </div>
        )}
      </div>

      {layout === "grid" ? (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {media.map((item, position) => (
            <li key={item.id} className="min-w-0">
              <button type="button" aria-label={`Mở ${label(item, position)}`} onClick={() => { setIndex(position); setLayout("slideshow"); }}
                className="block aspect-square w-full overflow-hidden rounded-xl bg-surface-container hover:ring-2 hover:ring-primary">
                <MediaThumbnail item={item} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className={`grid min-w-0 gap-3 ${layout === "featured" && multiple ? "sm:grid-cols-[minmax(0,1fr)_5rem]" : ""}`}>
          <div className="h-[clamp(12rem,47vw,32rem)] overflow-hidden rounded-2xl bg-inverse-surface">
            <MediaFrame key={current.id} item={current} label={label(current, index)} />
          </div>
          {multiple && layout === "featured" && (
            <ul aria-label="Chọn khoảnh khắc" className="flex max-w-full gap-2 overflow-x-auto p-0.5 sm:max-h-[clamp(12rem,47vw,32rem)] sm:flex-col sm:overflow-y-auto">
              {media.map((item, position) => (
                <li key={item.id} className="shrink-0">
                  <button type="button" aria-label={label(item, position)} aria-pressed={position === index} onClick={() => setIndex(position)}
                    className="block aspect-square w-16 overflow-hidden rounded-lg border-2 border-transparent bg-surface-container hover:border-primary/50 aria-pressed:border-primary sm:w-full">
                    <MediaThumbnail item={item} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {multiple && layout === "slideshow" && (
            <div className="flex items-center justify-center gap-3">
              <button type="button" aria-label="Khoảnh khắc trước" className={navigationButton} onClick={() => setIndex((index + media.length - 1) % media.length)}>
                <ChevronLeft aria-hidden="true" className="size-5" />
              </button>
              <p aria-live="polite" className="min-w-14 text-center text-sm font-semibold tabular-nums">{index + 1} / {media.length}</p>
              <button type="button" aria-label="Khoảnh khắc tiếp theo" className={navigationButton} onClick={() => setIndex((index + 1) % media.length)}>
                <ChevronRight aria-hidden="true" className="size-5" />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
