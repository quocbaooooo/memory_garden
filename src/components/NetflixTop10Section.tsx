"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Film } from "lucide-react";
import type { Topic } from "@/lib/discussions";

interface NetflixTop10SectionProps {
  heading: string;
  movies: Topic[];
  shows: Topic[];
  moviesUrl: string;
  showsUrl: string;
}

export function NetflixTop10Section({
  heading,
  movies,
  shows,
  moviesUrl,
  showsUrl,
}: NetflixTop10SectionProps) {
  const [category, setCategory] = useState<"movies" | "shows">("movies");
  const items = category === "shows" ? shows : movies;
  const externalUrl = category === "shows" ? showsUrl : moviesUrl;

  return (
    <section className="min-w-0 rounded-3xl bg-surface-container-low p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Film aria-hidden="true" className="size-5 text-secondary" /> {heading}
          </h2>
          <p className="mt-0.5 text-xs text-on-surface-variant">
            Cập nhật theo tuần · Bảng xếp hạng Netflix Việt Nam
          </p>
        </div>
        <div
          role="group"
          aria-label="Chọn loại bảng xếp hạng Netflix"
          className="inline-flex rounded-full bg-surface-container p-1 text-xs font-semibold"
        >
          <button
            type="button"
            aria-pressed={category === "movies"}
            onClick={() => setCategory("movies")}
            className={`rounded-full px-3 py-1 transition ${
              category === "movies"
                ? "bg-primary text-on-primary shadow-2xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            🎬 Movies
          </button>
          <button
            type="button"
            aria-pressed={category === "shows"}
            onClick={() => setCategory("shows")}
            className={`rounded-full px-3 py-1 transition ${
              category === "shows"
                ? "bg-primary text-on-primary shadow-2xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            📺 Shows
          </button>
        </div>
      </div>

      {items.length > 0 ? (
        <ol className="grid gap-2">
          {items.map((topic, index) => (
            <li
              key={`${category}-${topic.id}`}
              className="flex min-w-0 items-center gap-3 rounded-2xl bg-surface-container-lowest p-2.5 shadow-2xs"
            >
              <span className="w-5 shrink-0 text-center text-xs font-semibold tabular-nums text-on-surface-variant">
                {index + 1}
              </span>
              <span className="grid h-14 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-primary-fixed/60 text-primary">
                {topic.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={topic.imageUrl} alt="" className="size-full object-cover" />
                ) : (
                  <Film aria-hidden="true" className="size-5" />
                )}
              </span>
              <Link
                href={`/discussions/${topic.id}`}
                className="group flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl px-1 py-0.5 hover:text-primary"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold group-hover:underline">
                    {topic.title}
                  </span>
                  {topic.subtitle && (
                    <span className="block truncate text-xs text-on-surface-variant">
                      {topic.subtitle}
                    </span>
                  )}
                </span>
                <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-primary" />
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p role="status" className="text-sm text-on-surface-variant">
          Chưa có phim mới để hiển thị.
        </p>
      )}

      <a
        href={externalUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
      >
        Xem bảng xếp hạng trên Netflix Tudum <ArrowUpRight aria-hidden="true" className="size-3" />
      </a>
    </section>
  );
}
