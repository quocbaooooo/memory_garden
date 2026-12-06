import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ArrowUpRight, Film, Music2 } from "lucide-react";
import type { Mood } from "@prisma/client";
import { DiscussionCommentForm } from "@/components/DiscussionForms";
import { DiscussionSpotifyPlayer } from "@/components/DiscussionSpotifyPlayer";
import { MOOD_META } from "@/components/labels";
import { readSession } from "@/lib/auth";
import { findTopic, validTopicId } from "@/lib/discussions";
import { prisma } from "@/lib/prisma";
import { SpotifyEmbedError } from "@/lib/spotify-embed";
import { NguonCError } from "@/lib/nguonc";

const commentsPerPage = 30;
const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

async function listComments(topicId: string, page: number) {
  try {
    return await prisma.discussionComment.findMany({
      where: { topicId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * commentsPerPage,
      take: commentsPerPage + 1,
      select: {
        id: true,
        title: true,
        content: true,
        mood: true,
        imageUrls: true,
        spotifyId: true,
        createdAt: true,
        user: { select: { displayName: true } },
      },
    });
  } catch (error) {
    console.error("Could not load discussion comments", error);
    return null;
  }
}

export default async function DiscussionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const [{ id }, { page: param }, session] = await Promise.all([params, searchParams, readSession()]);
  if (!validTopicId(id)) notFound();
  const number = Number(param);
  const page = Number.isInteger(number) && number > 0 && number <= 1000 ? number : 1;
  const path = `/discussions/${id}`;
  if (!session?.user?.id) redirect(`/login?next=${encodeURIComponent(path)}`);
  const comments = listComments(id, page);
  const topic = await findTopic(id).catch((error) => {
    if ((error instanceof NguonCError || error instanceof SpotifyEmbedError) && error.status === 404) return null;
    console.error("Could not load discussion topic", error);
    return undefined;
  });

  if (topic === null) notFound();
  const isFilm = id.startsWith("film-");
  const isNguonCFilm = id.startsWith("film-nguonc-");
  const isNetflixFilm = id.startsWith("film-netflix-");
  const isSpotify = id.startsWith("spotify-");

  const saveQuery = new URLSearchParams();
  if (topic) {
    if (isFilm) {
      saveQuery.set("title", `Kỷ niệm xem ${topic.title}`);
      saveQuery.set("filmId", id);
      saveQuery.set("filmTitle", topic.title);
      if (topic.imageUrl) saveQuery.set("filmPoster", topic.imageUrl);
    } else {
      saveQuery.set("title", `Giai điệu ${topic.title}`);
      if (isSpotify) {
        saveQuery.set("spotifyId", id.slice("spotify-".length));
        saveQuery.set("songTitle", topic.title);
        if (topic.subtitle) saveQuery.set("songArtist", topic.subtitle);
        if (topic.imageUrl) saveQuery.set("songCover", topic.imageUrl);
      }
    }
  }
  const saveToGardenHref = `/memories/new?${saveQuery.toString()}`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 md:py-10">
      <Link href="/discussions" className="text-sm font-semibold text-primary hover:underline">← Thảo luận phim &amp; nhạc</Link>
      {!topic ? (
        <p className="mt-5 rounded-2xl bg-surface-container-low p-5 text-sm">Chưa tải được chủ đề này. Hãy quay lại sau.</p>
      ) : (
        <>
          <header className="mt-4 flex items-center gap-4 rounded-3xl bg-surface-container-low p-4 sm:p-6">
            <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-container text-primary sm:size-24">
              {topic.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={topic.imageUrl} alt="" width={96} height={96} className="size-full object-cover" />
              ) : isFilm ? <Film aria-hidden="true" className="size-8" /> : <Music2 aria-hidden="true" className="size-8" />}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-primary">{isFilm ? "Phim" : "Bài hát"}</p>
              <h1 className="mt-1 font-display text-2xl font-semibold sm:text-3xl">{topic.title}</h1>
              {topic.subtitle && <p className="mt-1 text-sm text-on-surface-variant">{topic.subtitle}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <a href={topic.externalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                  Mở trên {isNguonCFilm ? "Nguồn C" : isNetflixFilm ? "Netflix Tudum" : isFilm ? "TMDB" : isSpotify ? "Spotify" : "Apple Music"} <ArrowUpRight aria-hidden="true" className="size-4" />
                </a>
                <Link
                  href={saveToGardenHref}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-on-primary shadow-2xs transition hover:bg-primary-container"
                >
                  🌱 Lưu vào vườn của tôi
                </Link>
              </div>
            </div>
          </header>
          {isSpotify && (
            <div className="mt-4">
              <DiscussionSpotifyPlayer spotifyId={id.slice("spotify-".length)} title={topic.title} />
            </div>
          )}
          <Suspense fallback={<p role="status" className="mt-6 text-sm text-on-surface-variant">Đang tải bình luận…</p>}>
            <DiscussionComments id={id} path={path} page={page} result={comments} />
          </Suspense>
        </>
      )}
    </div>
  );
}

async function DiscussionComments({ id, path, page, result }: { id: string; path: string; page: number; result: ReturnType<typeof listComments> }) {
  const comments = await result;
  return (
    <section className="mt-6 rounded-3xl border border-outline-variant/30 bg-surface-container-lowest p-4 sm:p-6">
      <h2 className="mb-4 text-lg font-semibold">Bình luận</h2>
      {comments && page === 1 && <DiscussionCommentForm topicId={id} />}
      {comments?.length ? (
        <ol className="mt-4 divide-y divide-outline-variant/30">
          {comments.slice(0, commentsPerPage).map((comment) => {
            const images = Array.isArray(comment.imageUrls)
              ? comment.imageUrls.filter((u): u is string => typeof u === "string")
              : [];
            const moodMeta = comment.mood && comment.mood in MOOD_META
              ? MOOD_META[comment.mood as Mood]
              : null;
            return (
              <li key={comment.id} className="space-y-2.5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-sm font-semibold">{comment.user.displayName}</span>
                    <time dateTime={comment.createdAt.toISOString()} className="text-xs text-on-surface-variant">{dateFormat.format(comment.createdAt)}</time>
                  </div>
                  {moodMeta && (
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${moodMeta.badgeClass}`}>
                      {moodMeta.emoji} {moodMeta.label}
                    </span>
                  )}
                </div>
                {comment.title && (
                  <h3 className="font-display text-lg font-semibold text-on-surface">
                    {comment.title}
                  </h3>
                )}
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{comment.content}</p>
                {images.length > 0 && (
                  <div className={`grid gap-2 ${images.length === 1 ? "max-w-sm grid-cols-1" : "grid-cols-2 sm:grid-cols-4"}`}>
                    {images.map((url, idx) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={`${url}-${idx}`} src={url} alt="" className="aspect-square w-full rounded-xl object-cover shadow-2xs" />
                    ))}
                  </div>
                )}
                {comment.spotifyId && (
                  <div className="max-w-md pt-1">
                    <DiscussionSpotifyPlayer spotifyId={comment.spotifyId} title={comment.title ?? "Nhạc đính kèm"} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-4 text-sm text-on-surface-variant">
          {comments === null ? "Chưa tải được bình luận. Hãy thử tải lại trang." : page === 1 ? "Chưa có bình luận nào." : "Trang này không có bình luận."}
        </p>
      )}
      <nav aria-label="Trang bình luận" className="flex flex-wrap gap-4 text-sm font-semibold text-primary">
        {page > 1 && <Link href={page === 2 ? path : `${path}?page=${page - 1}`} className="hover:underline">Bình luận mới hơn</Link>}
        {comments && comments.length > commentsPerPage && page < 1000 && (
          <Link href={`${path}?page=${page + 1}`} className="hover:underline">Bình luận cũ hơn</Link>
        )}
      </nav>
    </section>
  );
}
