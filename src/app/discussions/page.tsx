import Link from "next/link";
import Form from "next/form";
import { redirect } from "next/navigation";
import { cache, Suspense } from "react";
import { unstable_cache } from "next/cache";
import { ArrowLeft, ArrowRight, ArrowUpRight, Film, Flame, MessageCircle, Music2, Search, Sparkles } from "lucide-react";
import { CreateDiscussionTrigger } from "@/components/CreateDiscussionTrigger";
import type { SelectedDiscussionMedia } from "@/components/CreateDiscussionWizard";
import { OpenSpotifyDiscussion } from "@/components/DiscussionForms";
import { DiscussionSpotifyPlayer } from "@/components/DiscussionSpotifyPlayer";
import { RetryLatestFilms } from "@/components/RetryLatestFilms";
import { TrackPreview, TrackPreviewProvider } from "@/components/TrackPreview";
import { readSession } from "@/lib/auth";
import { buildThreadVisibilityWhere, THREAD_MOODS, type ThreadMoodKey } from "@/lib/discussion-threads";
import { DISCUSSION_FEED_TAG, MUSIC_CHART_URL, NETFLIX_TOP10_TV_URL, NETFLIX_TOP10_URL, latestFilms, searchDiscussionFilms, trendingSongs, type Topic } from "@/lib/discussions";
import { NetflixTop10Section } from "@/components/NetflixTop10Section";
import { searchItunesSongs } from "@/lib/itunes";
import { prisma } from "@/lib/prisma";
import { getSpotifyEmbed } from "@/lib/spotify-embed";

const feedCache = { tags: [DISCUSSION_FEED_TAG], revalidate: 60 };

const readRecent = unstable_cache(async () => prisma.discussionTopic.findMany({
  where: { OR: [{ isPinned: true }, { comments: { some: {} } }] },
  take: 8,
  orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }, { id: "desc" }],
  select: {
    id: true, title: true, subtitle: true, imageUrl: true, externalUrl: true, isPinned: true, updatedAt: true,
    _count: { select: { comments: true } },
    comments: {
      take: 1,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { content: true, user: { select: { displayName: true } } },
    },
  },
}), ["discussion-recent-v1"], feedCache);

function recentDiscussions() {
  return readRecent().catch((error) => {
    console.error("Could not load recent discussions", error);
    return null;
  });
}

type MediaTopic = Topic & { previewUrl?: string | null };

const readWeekly = unstable_cache(async () => {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  return prisma.$queryRaw<Array<Topic & { activity: number }>>`
    WITH activity AS (
      SELECT "topicId", COUNT(*)::integer AS activity
      FROM "DiscussionComment"
      WHERE "createdAt" >= ${since}
        AND ("topicId" LIKE 'film-%' OR "topicId" LIKE 'apple-%' OR "topicId" LIKE 'spotify-%')
      GROUP BY "topicId"
    ),
    ranked AS (
      SELECT *, ROW_NUMBER() OVER (
        PARTITION BY "topicId" LIKE 'film-%'
        ORDER BY activity DESC, "topicId" ASC
      ) AS position
      FROM activity
    )
    SELECT topic.id, topic.title, topic.subtitle, topic."imageUrl", topic."externalUrl", ranked.activity
    FROM ranked
    JOIN "DiscussionTopic" AS topic ON topic.id = ranked."topicId"
    WHERE ranked.position <= 2
    ORDER BY ranked.activity DESC, ranked."topicId" ASC
  `;
}, ["discussion-weekly-v1"], feedCache);

function weeklyTopics() {
  return readWeekly().catch((error) => {
    console.error("Could not load weekly discussions", error);
    return [];
  });
}

function TopicPlayback({ topic, inline = false }: { topic: MediaTopic; inline?: boolean }) {
  if (topic.id.startsWith("spotify-")) return <DiscussionSpotifyPlayer spotifyId={topic.id.slice(8)} title={topic.title} inline={inline} />;
  const playback = topic.id.startsWith("apple-") ? <AppleTopicPlayback topic={topic} /> : null;
  return inline && playback ? <div className="sm:col-start-2 sm:row-start-1 sm:justify-self-end">{playback}</div> : playback;
}

function AppleTopicPlayback({ topic }: { topic: MediaTopic }) {
  const url = topic.previewUrl === undefined ? "/api/itunes/preview/" + topic.id.slice(6) : topic.previewUrl;
  return <TrackPreview id={topic.id} title={topic.title} url={url} storeUrl={topic.externalUrl} />;
}

const spotifyArtwork = cache(async (id: string) => (await getSpotifyEmbed(`https://open.spotify.com/track/${id}`).catch(() => null))?.coverUrl);

function TopicArtwork({ topic, className }: { topic: Topic; className: string }) {
  const fallback = <TopicImage src={topic.imageUrl || "/discussion-cover.webp"} className={className} />;
  if (topic.imageUrl || !/^spotify-[A-Za-z0-9]{22}$/.test(topic.id)) return fallback;
  return (
    <Suspense fallback={fallback}>
      <SpotifyArtwork id={topic.id.slice(8)} className={className} />
    </Suspense>
  );
}

async function SpotifyArtwork({ id, className }: { id: string; className: string }) {
  return <TopicImage src={await spotifyArtwork(id) || "/discussion-cover.webp"} className={className} />;
}

function TopicImage({ src, className }: { src: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" decoding="async" className={className} />;
}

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
          {topic.id.startsWith("apple-") && (
            <div className={ranked ? "mt-2 pl-7 sm:pl-[84px]" : "mt-2 sm:pl-14"}>
              <AppleTopicPlayback topic={topic} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

const recentDate = new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "numeric", timeZone: "Asia/Ho_Chi_Minh" });

type RecentTopics = NonNullable<Awaited<ReturnType<typeof recentDiscussions>>>;

function RecentConversations({ recent }: { recent: (RecentTopics[number] & MediaTopic)[] | null }) {
  return (
    <section id="thao-luan-gan-day" aria-labelledby="recent-heading" className="scroll-mt-20 rounded-3xl border border-primary/15 bg-primary-fixed/25 p-3 sm:p-4">
      <div className="mb-3 flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary">
          <MessageCircle aria-hidden="true" className="size-5" />
        </span>
        <h2 id="recent-heading" className="font-display text-xl font-semibold sm:text-2xl">Thảo luận gần đây</h2>
      </div>
      {recent?.length ? (
        <ul className="grid gap-2">
          {recent.map((topic) => {
            const latest = topic.comments[0];
            return (
              <li key={topic.id} className="flex min-w-0 items-start gap-3 rounded-2xl border border-primary/15 bg-surface-container-lowest p-2.5">
                <span className="size-12 shrink-0 overflow-hidden rounded-xl bg-primary-fixed/60 sm:size-14">
                  <TopicArtwork topic={topic} className="size-full object-cover" />
                </span>
                <div className="grid min-w-0 flex-1 items-center gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <div className="min-w-0 space-y-0.5">
                    <Link href={`/discussions/${topic.id}`} className="group flex w-fit max-w-full items-center gap-x-2 text-sm font-semibold hover:text-primary">
                      {topic.isPinned && (
                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          📌 Đã ghim
                        </span>
                      )}
                      <span className="shrink-0 text-xs font-medium text-on-surface-variant">{topic.id.startsWith("film-") ? "Phim" : "Bài hát"}</span>
                      <span className="min-w-0 truncate group-hover:underline">{topic.title}</span>
                      <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                    </Link>
                    {topic.subtitle && <p className="truncate text-xs text-on-surface-variant">{topic.subtitle}</p>}
                    {latest && (
                      <p className="truncate text-xs text-on-surface-variant">
                        <span className="font-semibold text-on-surface">{latest.user.displayName}</span> · {latest.content}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-on-surface-variant">
                      <Link href={`/discussions/${topic.id}`} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                        <MessageCircle aria-hidden="true" className="size-3.5" />{topic._count.comments} bình luận
                      </Link>
                      <time dateTime={new Date(topic.updatedAt).toISOString()}>{recentDate.format(new Date(topic.updatedAt))}</time>
                    </div>
                  </div>
                  <TopicPlayback topic={topic} inline />
                </div>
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

function HotDiscussions({ activity, films, songs }: {
  activity: ReturnType<typeof weeklyTopics>;
  films: Promise<Topic[] | null>;
  songs: Promise<Topic[] | null>;
}) {
  return (
    <section id="chu-de-noi-bat" aria-labelledby="hot-heading" className="scroll-mt-20 rounded-[28px] border border-secondary-container bg-secondary-container/25 p-4 sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary text-on-secondary"><Flame aria-hidden="true" className="size-5" /></span>
        <div>
          <h2 id="hot-heading" className="font-display text-xl font-semibold sm:text-2xl">Chủ đề nổi bật</h2>
          <p className="mt-0.5 text-xs text-on-surface-variant">Xếp theo số bình luận trong 7 ngày qua</p>
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Suspense fallback={<SectionLoading label="Đang tải chủ đề phim…" />}>
          <HotTopicGroup kind="film" activity={activity} suggestions={films} />
        </Suspense>
        <Suspense fallback={<SectionLoading label="Đang tải chủ đề nhạc…" />}>
          <HotTopicGroup kind="music" activity={activity} suggestions={songs} />
        </Suspense>
      </div>
    </section>
  );
}

async function HotTopicGroup({ kind, activity, suggestions }: {
  kind: "film" | "music";
  activity: ReturnType<typeof weeklyTopics>;
  suggestions: Promise<Topic[] | null>;
}) {
  const isFilm = kind === "film";
  const Icon = isFilm ? Film : Music2;
  const ranked = (await activity).filter((topic) => topic.id.startsWith("film-") === isFilm);

  return (
    <section className="min-w-0">
      <h3 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-on-surface">
        <Icon aria-hidden="true" className="size-4 text-secondary" />
        {isFilm ? "Phim" : "Nhạc"}
      </h3>
      <ul className="grid gap-3">
        {ranked.map((topic) => <HotTopicCard key={topic.id} topic={topic} label={`${topic.activity} bình luận trong 7 ngày`} />)}
        {ranked.length < 2 && (
          <Suspense fallback={ranked.length ? null : <li className="text-sm text-on-surface-variant">Đang tải gợi ý…</li>}>
            <HotTopicSuggestions ranked={ranked} suggestions={suggestions} label={isFilm ? "Mới cập nhật" : "Top Apple Music Việt Nam"} />
          </Suspense>
        )}
      </ul>
    </section>
  );
}

async function HotTopicSuggestions({ ranked, suggestions, label }: { ranked: Topic[]; suggestions: Promise<Topic[] | null>; label: string }) {
  const ids = new Set(ranked.map((topic) => topic.id));
  const topics = (await suggestions ?? []).filter((topic) => !ids.has(topic.id)).slice(0, 2 - ranked.length);
  if (!topics.length && !ranked.length) return <li className="text-sm text-on-surface-variant">Chưa có chủ đề để hiển thị.</li>;
  return topics.map((topic) => <HotTopicCard key={topic.id} topic={topic} label={label} />);
}

function HotTopicCard({ topic, label }: { topic: Topic; label: string }) {
  const isFilm = topic.id.startsWith("film-");
  return (
    <li className="min-w-0 rounded-2xl border border-outline-variant/15 bg-surface-container-lowest p-3 shadow-xs transition hover:shadow-sm">
      <div className="flex items-start gap-3">
        <Link
          href={`/discussions/${topic.id}`}
          aria-label={topic.title}
          className={`shrink-0 overflow-hidden rounded-xl bg-primary-fixed/50 ${
            isFilm ? "h-24 w-16" : "size-20"
          }`}
        >
          <TopicArtwork topic={topic} className="size-full object-cover transition-transform duration-300 hover:scale-105" />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-semibold text-on-surface-variant">
                {isFilm ? "Phim" : "Bài hát"}
              </span>
              <span className="truncate text-[11px] font-medium text-primary">{label}</span>
            </div>

            <Link
              href={`/discussions/${topic.id}`}
              className="group mt-1.5 flex items-center gap-1 text-sm font-semibold text-on-surface hover:text-primary"
            >
              <span className="truncate group-hover:underline">{topic.title}</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
            </Link>

            {topic.subtitle && (
              <p className="mt-0.5 truncate text-xs text-on-surface-variant" title={topic.subtitle}>
                {topic.subtitle}
              </p>
            )}
          </div>

          <TopicPlayback topic={topic} />
        </div>
      </div>
    </li>
  );
}

function DiscussionHeader() {
  return (
    <header>
      <Link href="/explore" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
        <ArrowLeft aria-hidden="true" className="size-3.5" /> Khám phá
      </Link>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-on-surface sm:text-4xl">Thảo luận phim &amp; nhạc</h1>
      <p className="mt-1.5 text-sm leading-relaxed text-on-surface-variant">
        Chia sẻ cảm nhận về phim và nhạc với những người cùng sở thích.
      </p>
    </header>
  );
}

const queryLimit = 120;
const searchSources = {
  music: { label: "bài hát", search: searchItunesSongs, errorMessage: "Chưa tải được kết quả từ iTunes. Hãy thử lại sau." },
  film: { label: "phim", search: searchDiscussionFilms, errorMessage: "Chưa tải được kết quả tìm phim. Hãy thử lại sau." },
};
type SearchMode = keyof typeof searchSources;

const filmHeading = "Top 10 phim Netflix hiện tại";
const songHeading = "Nhạc được nghe nhiều tại Việt Nam";

function SectionLoading({ label }: { label: string }) {
  return <p role="status" className="rounded-3xl bg-surface-container-low p-5 text-sm text-on-surface-variant">{label}</p>;
}

async function RecentDiscussionSection({ recent }: { recent: ReturnType<typeof recentDiscussions> }) {
  const topics = await recent;
  return <RecentConversations recent={topics} />;
}

async function FilmSection({
  movies,
  shows,
}: {
  movies: Promise<Topic[] | null>;
  shows: Promise<Topic[] | null>;
}) {
  const [movieItems, showItems] = await Promise.all([movies, shows]);
  if (movieItems === null && showItems === null) {
    return (
      <section className="min-w-0 rounded-3xl bg-surface-container-low p-4 sm:p-5">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Film aria-hidden="true" className="size-5 text-secondary" /> {filmHeading}</h2>
        <RetryLatestFilms />
      </section>
    );
  }
  return (
    <NetflixTop10Section
      heading={filmHeading}
      movies={movieItems ?? []}
      shows={showItems ?? []}
      moviesUrl={NETFLIX_TOP10_URL}
      showsUrl={NETFLIX_TOP10_TV_URL}
    />
  );
}

async function MusicChart({ songs }: { songs: Promise<Topic[] | null> }) {
  const chartSongs = await songs;
  return (
    <section className="min-w-0 rounded-3xl bg-primary-fixed/20 p-4 sm:p-5">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Music2 aria-hidden="true" className="size-5 text-primary" /> {songHeading}</h2>
      {chartSongs?.length ? (
        <TopicGrid topics={chartSongs.slice(0, 6)} ranked />
      ) : (
        <p className="text-sm text-on-surface-variant">Chưa tải được bảng xếp hạng.</p>
      )}
      <a href={MUSIC_CHART_URL} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
        Xem Top 100 trên Apple Music <ArrowUpRight aria-hidden="true" className="size-3" />
      </a>
      <div className="mt-4 border-t border-outline-variant/40 pt-4">
        <OpenSpotifyDiscussion />
      </div>
    </section>
  );
}

async function DiscussionSearchResults({ term, mode }: { term: string; mode: SearchMode }) {
  if (term.length > queryLimit) {
    return <p role="status" className="text-sm text-error">Từ khóa tìm kiếm chỉ được dài tối đa {queryLimit} ký tự.</p>;
  }
  const source = searchSources[mode];
  const matches = await source.search(term).catch(() => null);
  if (matches === null) return <p role="status" className="text-sm text-error">{source.errorMessage}</p>;
  if (!matches.length) return <p role="status" className="text-sm text-on-surface-variant">Không tìm thấy {source.label} phù hợp.</p>;
  return (
    <>
      <h2 className="mb-2 break-words text-sm font-semibold">Kết quả cho “{term}”</h2>
      <TopicGrid topics={matches} />
    </>
  );
}

function DiscussionSearch({
  term,
  mode,
  trigger,
}: {
  term: string;
  mode: SearchMode;
  trigger: React.ReactNode;
}) {
  const searchKey = mode + ":" + term;
  return (
    <section id="itunes-search" aria-label="Tìm phim và bài hát" className="scroll-mt-20">
      <div className="flex flex-wrap items-center gap-2">
        <Form action="/discussions" role="search" key={searchKey} className="flex min-w-0 flex-1 gap-2">
          <label htmlFor="discussion-search-type" className="sr-only">Loại nội dung</label>
          <select id="discussion-search-type" name="type" defaultValue={mode} className="min-h-10 rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-2.5 text-sm font-semibold text-on-surface">
            <option value="music">Bài hát</option>
            <option value="film">Phim</option>
          </select>
          <label htmlFor="discussion-query" className="sr-only">Tên phim, bài hát hoặc nghệ sĩ</label>
          <input
            id="discussion-query"
            name="q"
            type="search"
            required
            maxLength={queryLimit}
            defaultValue={term.slice(0, queryLimit)}
            placeholder="Tên phim, bài hát hoặc nghệ sĩ"
            className="min-h-10 min-w-0 flex-1 rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-3 text-sm"
          />
          <button type="submit" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-semibold text-on-primary hover:bg-primary-container">
            <Search aria-hidden="true" className="size-4" /> Tìm
          </button>
        </Form>
        {trigger}
      </div>
      {term && (
        <div className="mt-3">
          <Suspense key={searchKey} fallback={<SectionLoading label={`Đang tìm ${searchSources[mode].label}…`} />}>
            <DiscussionSearchResults term={term} mode={mode} />
          </Suspense>
        </div>
      )}
    </section>
  );
}

export default async function DiscussionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; type?: string | string[]; music?: string | string[] }>;
}) {
  const [session, { q, type, music }] = await Promise.all([readSession(), searchParams]);
  if (!session?.user?.id) redirect("/login?next=%2Fdiscussions");
  const mode = type === "film" ? "film" : "music";
  const legacyTerm = mode === "music" && typeof music === "string" ? music : "";
  const term = (typeof q === "string" ? q : legacyTerm).trim();
  const films = latestFilms("movies").catch((error) => {
    console.error("Could not load latest Netflix movies", error);
    return null;
  });
  const shows = latestFilms("shows").catch((error) => {
    console.error("Could not load latest Netflix shows", error);
    return null;
  });
  const songs = trendingSongs().catch(() => null);
  const recent = recentDiscussions();
  const activity = weeklyTopics();

  const [hotSongList, hotFilmList, userThreads] = await Promise.all([
    songs,
    films,
    prisma.discussionThread.findMany({
      where: buildThreadVisibilityWhere(session.user.id),
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        user: { select: { displayName: true } },
        _count: { select: { comments: true } },
      },
    }).catch(() => []),
  ]);

  const hotSongsForWizard: SelectedDiscussionMedia[] = (hotSongList ?? [])
    .slice(0, 4)
    .map((s) => ({
      mediaType: "SONG",
      mediaRefId: s.id,
      mediaTitle: s.title,
      mediaSubtitle: s.subtitle,
      mediaImageUrl: s.imageUrl,
      mediaExternalUrl: s.externalUrl,
      mediaPreviewUrl:
        "previewUrl" in s && typeof s.previewUrl === "string" ? s.previewUrl : null,
    }));

  const hotFilmsForWizard: SelectedDiscussionMedia[] = (hotFilmList ?? [])
    .slice(0, 4)
    .map((f) => ({
      mediaType: "FILM",
      mediaRefId: f.id,
      mediaTitle: f.title,
      mediaSubtitle: f.subtitle,
      mediaImageUrl: f.imageUrl,
      mediaExternalUrl: f.externalUrl,
      mediaPreviewUrl: null,
    }));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 md:py-8 lg:px-8">
      <TrackPreviewProvider>
        <DiscussionHeader />
        <DiscussionSearch
          term={term}
          mode={mode}
          trigger={
            <CreateDiscussionTrigger
              creatorName={session.user.name ?? "Bạn"}
              hotSongs={hotSongsForWizard}
              hotFilms={hotFilmsForWizard}
            />
          }
        />

        {userThreads.length > 0 && (
          <section className="rounded-[20px] border border-[#5B8C5A]/20 bg-[#FDF6EC] p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="size-5 text-[#5B8C5A]" />
              <h2 className="font-display text-xl font-semibold text-[#2D2A26]">
                Chủ đề cảm xúc vừa mở
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {userThreads.map((t) => {
                const moodInfo =
                  THREAD_MOODS[t.mood as ThreadMoodKey] ?? THREAD_MOODS.VUI_VE;
                const count = t._count.comments;
                return (
                  <Link
                    key={t.id}
                    href={`/discussions/thread/${t.id}`}
                    className="group rounded-[20px] bg-white p-4 shadow-[0_4px_16px_rgba(45,42,38,0.05)] hover:shadow-md transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      {t.mediaImageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={t.mediaImageUrl}
                          alt={t.mediaTitle}
                          className="size-14 rounded-xl object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold mb-1 ${moodInfo.badgeClass}`}
                        >
                          {moodInfo.emoji} {moodInfo.label}
                        </span>
                        <h3 className="font-display text-base font-semibold text-[#2D2A26] group-hover:text-[#5B8C5A] line-clamp-2">
                          {t.title}
                        </h3>
                        <p className="text-xs text-[#7A736A] truncate mt-0.5">
                          {t.mediaTitle}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#7A736A] pt-2 border-t border-[#7A736A]/10">
                      <span className="truncate font-medium text-[#2D2A26]">
                        {t.user.displayName}
                      </span>
                      <span className="shrink-0">
                        {count === 0
                          ? "0 bình luận — hãy là người đầu tiên chia sẻ"
                          : `${count} bình luận`}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
        <HotDiscussions activity={activity} films={films} songs={songs} />
        <Suspense fallback={<SectionLoading label="Đang tải thảo luận gần đây…" />}>
          <RecentDiscussionSection recent={recent} />
        </Suspense>

        <div id="dang-thinh-hanh" className="grid scroll-mt-20 items-start gap-5 lg:grid-cols-2">
          <Suspense fallback={<SectionLoading label="Đang tải Top 10 Netflix…" />}>
            <FilmSection movies={films} shows={shows} />
          </Suspense>
          <Suspense fallback={<SectionLoading label="Đang tải bảng xếp hạng nhạc…" />}>
            <MusicChart songs={songs} />
          </Suspense>
        </div>
      </TrackPreviewProvider>
    </div>
  );
}
