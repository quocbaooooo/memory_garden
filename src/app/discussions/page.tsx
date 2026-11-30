import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Film, MessageCircle, Music2, Search, Sprout } from "lucide-react";
import { OpenSpotifyDiscussion } from "@/components/DiscussionForms";
import { TrackPreview, TrackPreviewProvider } from "@/components/TrackPreview";
import { auth } from "@/lib/auth";
import { MUSIC_CHART_URL, latestFilms, trendingSongs, type Topic } from "@/lib/discussions";
import { findItunesSongs, searchItunesSongs } from "@/lib/itunes";
import { prisma } from "@/lib/prisma";

async function recentDiscussions() {
  try {
    return await prisma.discussionTopic.findMany({
      where: { comments: { some: {} } },
      take: 8,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      include: {
        _count: { select: { comments: true } },
        comments: {
          take: 1,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          select: { content: true, user: { select: { displayName: true } } },
        },
      },
    });
  } catch (error) {
    console.error("Could not load recent discussions", error);
    return null;
  }
}

type MediaTopic = Topic & { previewUrl?: string | null; storeUrl?: string };

function TopicGrid({ topics, ranked = false }: { topics: MediaTopic[]; ranked?: boolean }) {
  return (
    <ul className={`grid gap-2.5 ${ranked ? "" : "sm:grid-cols-2"}`}>
      {topics.map((topic, index) => (
        <li key={topic.id} className="min-w-0 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-3 transition-colors hover:border-primary/40">
          <Link href={`/discussions/${topic.id}`} className="group flex items-center gap-3">
            {ranked && <span className="w-4 shrink-0 text-center text-xs font-semibold tabular-nums text-on-surface-variant">{index + 1}</span>}
            <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-container text-primary">
              {topic.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={topic.imageUrl} alt="" width={44} height={44} loading="lazy" className="size-full object-cover" />
              ) : topic.id.startsWith("film-") ? <Film aria-hidden="true" className="size-5" /> : <Music2 aria-hidden="true" className="size-5" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold leading-snug group-hover:text-primary">{topic.title}</span>
              {topic.subtitle && <span className="block text-xs text-on-surface-variant">{topic.subtitle}</span>}
            </span>
            <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-primary" />
          </Link>
          {topic.previewUrl && (
            <div className={ranked ? "mt-2 pl-7 sm:pl-[84px]" : "mt-2 sm:pl-14"}>
              <TrackPreview id={topic.id} title={topic.title} url={topic.previewUrl} storeUrl={topic.storeUrl ?? topic.externalUrl} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

const recentDate = new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "numeric", timeZone: "Asia/Ho_Chi_Minh" });

function RecentConversations({ recent }: { recent: Awaited<ReturnType<typeof recentDiscussions>> }) {
  return (
    <section id="thao-luan-gan-day" aria-labelledby="recent-heading" className="scroll-mt-20 rounded-[28px] border border-primary/15 bg-primary-fixed/25 p-4 sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-on-primary">
          <MessageCircle aria-hidden="true" className="size-5" />
        </span>
        <h2 id="recent-heading" className="font-display text-xl font-semibold sm:text-2xl">Thảo luận gần đây</h2>
      </div>
      {recent?.length ? (
        <ul className={`grid gap-3 ${recent.length > 1 ? "sm:grid-cols-2" : ""} ${recent.length > 2 ? "2xl:grid-cols-3" : ""}`}>
          {recent.map((topic) => {
            const latest = topic.comments[0];
            const isFilm = topic.id.startsWith("film-");
            const Icon = isFilm ? Film : Music2;
            return (
              <li key={topic.id} className="min-w-0">
                <Link href={`/discussions/${topic.id}`} className="group flex h-full flex-col gap-3 rounded-2xl border border-primary/15 bg-surface-container-lowest p-4 shadow-sm transition hover:border-primary/45">
                  <div className="flex items-start gap-3">
                    <span className={`flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl ${isFilm ? "bg-secondary-container text-secondary" : "bg-primary-fixed/65 text-primary"}`}>
                      {topic.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={topic.imageUrl} alt="" width={40} height={40} loading="lazy" className="size-full object-cover" />
                      ) : <Icon aria-hidden="true" className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-medium text-primary">{isFilm ? "Phim" : "Bài hát"}</span>
                      <span className="block break-words text-sm font-semibold group-hover:text-primary">{topic.title}</span>
                    </span>
                    <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-primary" />
                  </div>
                  {latest && (
                    <div className="rounded-xl bg-surface-container-low p-3 text-xs leading-relaxed">
                      <p className="truncate font-semibold">{latest.user.displayName}</p>
                      <p className="mt-0.5 line-clamp-2 break-words text-on-surface-variant">{latest.content}</p>
                    </div>
                  )}
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-outline-variant/30 pt-2 text-xs text-on-surface-variant">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-primary"><MessageCircle aria-hidden="true" className="size-3.5" />{topic._count.comments} bình luận</span>
                    <time dateTime={topic.updatedAt.toISOString()}>{recentDate.format(topic.updatedAt)}</time>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-container-lowest px-4 py-3">
          <p className="text-sm text-on-surface-variant">{recent ? "Chọn một phim hoặc bài hát để mở lời." : "Chưa tải được các thảo luận gần đây. Hãy thử tải lại trang."}</p>
          {recent && <a href="#dang-thinh-hanh" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Chọn chủ đề <ArrowRight aria-hidden="true" className="size-4" /></a>}
        </div>
      )}
    </section>
  );
}

function DiscussionHero({ artwork }: { artwork: React.ReactNode }) {
  return (
    <header className="relative isolate overflow-hidden rounded-[30px] border border-outline-variant/30 bg-gradient-to-br from-surface-container-low via-secondary-container/50 to-primary-fixed/55 px-5 py-8 sm:px-8 sm:py-9 lg:px-10">
      <div className="absolute -right-16 -top-28 -z-10 size-72 rounded-full bg-surface-container-lowest/65 blur-3xl" />
      <div className="relative z-10 max-w-[34rem] xl:max-w-[min(34rem,65%)]">
        <Link href="/explore" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
          <ArrowLeft aria-hidden="true" className="size-3.5" /> Khám phá
        </Link>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-on-surface sm:text-5xl">Thảo luận phim &amp; nhạc</h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-on-surface-variant sm:text-base">
          Chia sẻ cảm nhận về một bộ phim hay, một bài hát đang nghe và gặp những người cùng sở thích.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <a href="#dang-thinh-hanh" className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-container">
            <Sprout aria-hidden="true" className="size-4" /> Khám phá chủ đề
          </a>
          <a href="#itunes-search" className="inline-flex items-center gap-2 rounded-xl bg-surface-container-lowest px-4 py-2.5 text-sm font-semibold text-primary hover:bg-surface">
            <Search aria-hidden="true" className="size-4" /> Tìm bài hát
          </a>
        </div>
      </div>
      {artwork}
    </header>
  );
}

async function DiscussionArtwork({ films, songs }: {
  films: Promise<Topic[] | null>;
  songs: Promise<Topic[] | null>;
}) {
  const [filmList, songList] = await Promise.all([films, songs]);
  const film = filmList?.[0];
  const song = songList?.[0];
  return (
      <div aria-hidden="true" className="absolute inset-y-0 right-7 hidden w-60 items-center justify-center gap-1 xl:flex 2xl:right-12">
        {[film, song].map((topic, index) => {
          const Icon = index === 0 ? Film : Music2;
          return (
            <div key={index} className={`w-28 rounded-2xl bg-surface-container-lowest p-2 pb-3 shadow-lg ${index === 0 ? "-rotate-10" : "mt-16 rotate-10"}`}>
              <span className="flex h-24 w-full items-center justify-center overflow-hidden rounded-xl bg-primary-fixed/55 text-primary">
                {topic?.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={topic.imageUrl} alt="" width={96} height={96} className="size-full object-cover" />
                ) : <Icon className="size-8" />}
              </span>
              <Icon className="mx-auto mt-2 size-4 text-primary" />
            </div>
          );
        })}
      </div>
  );
}

const musicQueryLimit = 120;
const filmHeading = "Phim mới cập nhật";
const songHeading = "Nhạc được nghe nhiều tại Việt Nam";

function SectionLoading({ label }: { label: string }) {
  return <p role="status" className="rounded-3xl bg-surface-container-low p-5 text-sm text-on-surface-variant">{label}</p>;
}

async function RecentDiscussionSection({ recent }: { recent: ReturnType<typeof recentDiscussions> }) {
  return <RecentConversations recent={await recent} />;
}

async function FilmSection({ films }: { films: Promise<Topic[] | null> }) {
  const items = await films;
  return (
    <section className="min-w-0 rounded-3xl bg-surface-container-low p-4 sm:p-5">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Film aria-hidden="true" className="size-5 text-secondary" /> {filmHeading}</h2>
      {items?.length ? <TopicGrid topics={items} ranked /> : (
        <p className="text-sm text-on-surface-variant">Chưa tải được phim mới từ Nguồn C.</p>
      )}
      <p className="mt-3 text-xs text-on-surface-variant">Dữ liệu phim từ <a href="https://phim.nguonc.com/api-document#api-movie" className="font-semibold text-primary hover:underline">Nguồn C</a></p>
    </section>
  );
}

async function MusicChart({ songs }: { songs: Promise<Topic[] | null> }) {
  const [chartSongs, session] = await Promise.all([songs, auth()]);
  return (
    <section className="min-w-0 rounded-3xl bg-primary-fixed/20 p-4 sm:p-5">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Music2 aria-hidden="true" className="size-5 text-primary" /> {songHeading}</h2>
      {chartSongs?.length ? (
        <Suspense fallback={<TopicGrid topics={chartSongs.slice(0, 6)} ranked />}>
          <ChartTracks songs={chartSongs} />
        </Suspense>
      ) : (
        <p className="text-sm text-on-surface-variant">Chưa tải được bảng xếp hạng.</p>
      )}
      <a href={MUSIC_CHART_URL} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
        Xem Top 100 trên Apple Music <ArrowUpRight aria-hidden="true" className="size-3" />
      </a>
      <div className="mt-4 border-t border-outline-variant/40 pt-4">
        {session?.user?.id ? <OpenSpotifyDiscussion /> : (
          <Link href="/login?next=%2Fdiscussions" className="text-sm font-semibold text-primary hover:underline">Đăng nhập để mở chủ đề từ link Spotify</Link>
        )}
      </div>
    </section>
  );
}

async function ChartTracks({ songs }: { songs: Topic[] }) {
  const chart = songs.slice(0, 6);
  const previews = await findItunesSongs(chart.map((song) => song.id.slice("apple-".length))).catch(() => []);
  const previewById = new Map(previews.map((song) => [song.id, song]));
  const chartTracks = chart.map((song) => {
    const preview = previewById.get(song.id);
    return { ...song, previewUrl: preview?.previewUrl, storeUrl: preview?.externalUrl };
  });
  return <TopicGrid topics={chartTracks} ranked />;
}

async function ItunesSearchResults({ term }: { term: string }) {
  if (term.length > musicQueryLimit) {
    return <p role="status" className="text-sm text-error">Từ khóa tìm kiếm chỉ được dài tối đa {musicQueryLimit} ký tự.</p>;
  }
  const matches = await searchItunesSongs(term).catch(() => null);
  if (matches === null) return <p role="status" className="text-sm text-error">Chưa kết nối được với iTunes. Hãy thử lại sau.</p>;
  if (!matches.length) return <p role="status" className="text-sm text-on-surface-variant">Không tìm thấy bài hát phù hợp.</p>;
  return (
    <>
      <h2 className="mb-2 break-words text-sm font-semibold">Kết quả cho “{term}”</h2>
      <TopicGrid topics={matches} />
    </>
  );
}

export default async function DiscussionsPage({
  searchParams,
}: {
  searchParams: Promise<{ music?: string | string[] }>;
}) {
  const { music } = await searchParams;
  const term = typeof music === "string" ? music.trim() : "";
  const films = latestFilms().catch(() => null);
  const songs = trendingSongs().catch(() => null);
  const recent = recentDiscussions();
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 md:py-8 lg:px-8">
      <TrackPreviewProvider>
        <DiscussionHero artwork={<Suspense><DiscussionArtwork films={films} songs={songs} /></Suspense>} />
        <Suspense fallback={<SectionLoading label="Đang tải thảo luận gần đây…" />}>
          <RecentDiscussionSection recent={recent} />
        </Suspense>

        <section id="itunes-search" className="scroll-mt-20 rounded-3xl bg-surface-container-low p-4 sm:p-5">
          <form action="/discussions#itunes-search" method="get">
            <label htmlFor="itunes-query" className="mb-2 block text-sm font-semibold">Tìm bài hát trên iTunes</label>
            <div className="flex gap-2">
              <input
                id="itunes-query"
                name="music"
                type="search"
                required
                maxLength={musicQueryLimit}
                defaultValue={term.slice(0, musicQueryLimit)}
                placeholder="Tên bài hát hoặc nghệ sĩ"
                className="min-w-0 flex-1 rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-3 py-2 text-sm"
              />
              <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-on-primary hover:bg-primary-container">
                <Search aria-hidden="true" className="size-4" />
                Tìm
              </button>
            </div>
          </form>
          {term && (
            <div className="mt-4">
              <Suspense key={term} fallback={<SectionLoading label="Đang tìm bài hát…" />}>
                <ItunesSearchResults term={term} />
              </Suspense>
            </div>
          )}
        </section>

        <div id="dang-thinh-hanh" className="grid scroll-mt-20 items-start gap-5 lg:grid-cols-2">
          <Suspense fallback={<SectionLoading label="Đang tải phim mới…" />}>
            <FilmSection films={films} />
          </Suspense>
          <Suspense fallback={<SectionLoading label="Đang tải bảng xếp hạng nhạc…" />}>
            <MusicChart songs={songs} />
          </Suspense>
        </div>
      </TrackPreviewProvider>
    </div>
  );
}
