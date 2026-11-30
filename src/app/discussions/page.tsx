import Link from "next/link";
import Form from "next/form";
import { redirect } from "next/navigation";
import { cache, Suspense } from "react";
import { unstable_cache } from "next/cache";
import { ArrowLeft, ArrowRight, ArrowUpRight, Film, Flame, MessageCircle, Music2, Search } from "lucide-react";
import { OpenSpotifyDiscussion } from "@/components/DiscussionForms";
import { DiscussionSpotifyPlayer } from "@/components/DiscussionSpotifyPlayer";
import { TrackPreview, TrackPreviewProvider } from "@/components/TrackPreview";
import { readSession } from "@/lib/auth";
import { DISCUSSION_FEED_TAG, MUSIC_CHART_URL, latestFilms, searchDiscussionFilms, trendingSongs, type Topic } from "@/lib/discussions";
import { searchItunesSongs } from "@/lib/itunes";
import { prisma } from "@/lib/prisma";
import { getSpotifyEmbed } from "@/lib/spotify-embed";

const feedCache = { tags: [DISCUSSION_FEED_TAG], revalidate: 60 };

const readRecent = unstable_cache(async () => prisma.discussionTopic.findMany({
  where: { comments: { some: {} } },
  take: 8,
  orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
  select: {
    id: true, title: true, subtitle: true, imageUrl: true, externalUrl: true, updatedAt: true,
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

function TopicCover({ topic }: { topic: Topic }) {
  return (
    <Link href={`/discussions/${topic.id}`} className="group relative isolate flex min-h-28 items-end overflow-hidden rounded-xl bg-[#2f472f] p-3 text-white sm:p-4">
      <TopicArtwork topic={topic} className="absolute inset-0 -z-20 size-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105" />
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/55 to-black/20" />
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium text-white">{topic.id.startsWith("film-") ? "Phim" : "Bài hát"}</span>
        <span className="block break-words font-semibold leading-snug">{topic.title}</span>
        {topic.subtitle && <span className="mt-0.5 block text-xs text-white/90">{topic.subtitle}</span>}
      </span>
      <ArrowUpRight aria-hidden="true" className="mb-0.5 ml-2 size-4 shrink-0" />
    </Link>
  );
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
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Icon aria-hidden="true" className="size-4 text-secondary" />{isFilm ? "Phim" : "Nhạc"}</h3>
      <ul className="grid items-start gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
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
  return (
    <li className="min-w-0 rounded-2xl bg-surface-container-lowest p-2.5 shadow-sm">
      <TopicCover topic={topic} />
      <p className="px-1 py-2 text-xs font-medium text-on-surface-variant">{label}</p>
      <TopicPlayback topic={topic} />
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
  music: { label: "bài hát", service: "iTunes", search: searchItunesSongs },
  film: { label: "phim", service: "Nguồn C", search: searchDiscussionFilms },
};
type SearchMode = keyof typeof searchSources;

const filmHeading = "Phim mới cập nhật";
const songHeading = "Nhạc được nghe nhiều tại Việt Nam";

function SectionLoading({ label }: { label: string }) {
  return <p role="status" className="rounded-3xl bg-surface-container-low p-5 text-sm text-on-surface-variant">{label}</p>;
}

async function RecentDiscussionSection({ recent }: { recent: ReturnType<typeof recentDiscussions> }) {
  const topics = await recent;
  return <RecentConversations recent={topics} />;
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
  if (matches === null) return <p role="status" className="text-sm text-error">Chưa tải được kết quả từ {source.service}. Hãy thử lại sau.</p>;
  if (!matches.length) return <p role="status" className="text-sm text-on-surface-variant">Không tìm thấy {source.label} phù hợp.</p>;
  return (
    <>
      <h2 className="mb-2 break-words text-sm font-semibold">Kết quả cho “{term}”</h2>
      <TopicGrid topics={matches} />
    </>
  );
}

function DiscussionSearch({ term, mode }: { term: string; mode: SearchMode }) {
  const searchKey = mode + ":" + term;
  return (
    <section id="itunes-search" aria-label="Tìm phim và bài hát" className="scroll-mt-20">
      <Form action="/discussions" role="search" key={searchKey} className="flex gap-2">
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
  const films = latestFilms().catch(() => null);
  const songs = trendingSongs().catch(() => null);
  const recent = recentDiscussions();
  const activity = weeklyTopics();
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 md:py-8 lg:px-8">
      <TrackPreviewProvider>
        <DiscussionHeader />
        <DiscussionSearch term={term} mode={mode} />
        <HotDiscussions activity={activity} films={films} songs={songs} />
        <Suspense fallback={<SectionLoading label="Đang tải thảo luận gần đây…" />}>
          <RecentDiscussionSection recent={recent} />
        </Suspense>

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
