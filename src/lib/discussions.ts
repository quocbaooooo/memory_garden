import "server-only";
import { cache } from "react";
import { findItunesSong } from "@/lib/itunes";
import { prisma } from "@/lib/prisma";
import { getSpotifyEmbed } from "@/lib/spotify-embed";
import { findFilm, listFilms, nguonCSlugPattern } from "@/lib/nguonc";

export const MUSIC_CHART_URL = "https://music.apple.com/vn/playlist/top-100-vietnam/pl.550110ec6feb4ae0aff364bcde6d1372";
export const NETFLIX_TOP10_URL = "https://www.netflix.com/tudum/top10/vietnam";
export const NETFLIX_TOP10_TV_URL = "https://www.netflix.com/tudum/top10/vietnam/tv";
export const DISCUSSION_FEED_TAG = "discussion-feed";

export type Topic = {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  externalUrl: string;
};

function filmTopic(film: Awaited<ReturnType<typeof listFilms>>["films"][number]): Topic {
  return {
    id: `film-nguonc-${film.slug}`,
    title: film.title,
    subtitle: film.year ? String(film.year) : null,
    imageUrl: film.posterUrl,
    externalUrl: film.externalUrl,
  };
}

export function spotifyTopic(track: Awaited<ReturnType<typeof getSpotifyEmbed>>): Topic {
  return {
    id: `spotify-${track.spotifyId}`,
    title: track.title,
    subtitle: track.artist || null,
    imageUrl: track.coverUrl,
    externalUrl: `https://open.spotify.com/track/${track.spotifyId}`,
  };
}

export function validTopicId(id: string) {
  if (id.startsWith("film-nguonc-")) {
    const slug = id.slice("film-nguonc-".length);
    return slug.length <= 240 && nguonCSlugPattern.test(slug);
  }
  if (id.startsWith("film-netflix-")) {
    const slug = id.slice("film-netflix-".length);
    return slug.length > 0 && slug.length <= 240 && nguonCSlugPattern.test(slug);
  }
  return /^(?:(?:film|apple)-\d{1,16}|spotify-[a-zA-Z0-9]{22})$/.test(id);
}

function toSlug(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120) || "netflix-film";
}

function decodeHtmlEntities(text: string) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

type NetflixEntry = {
  title: string;
  imageUrl: string | null;
};

export type NetflixCategory = "movies" | "shows";

async function fetchNetflixTop10(category: NetflixCategory): Promise<NetflixEntry[]> {
  const url = category === "shows" ? NETFLIX_TOP10_TV_URL : NETFLIX_TOP10_URL;
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Accept": "text/html,application/xhtml+xml",
      "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.8",
    },
    signal: AbortSignal.timeout(9000),
    next: { revalidate: 86400 },
  });
  if (!response.ok || !response.body) throw new Error("Không thể tải Top 10 Netflix.");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let html = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    html += decoder.decode(value, { stream: true });
    if (html.includes("More Details")) {
      await reader.cancel().catch(() => {});
      break;
    }
  }

  const stopIdx = html.indexOf("More Details");
  const slice = stopIdx > 0 ? html.slice(0, stopIdx) : html;

  const imageByTitle = new Map<string, string>();
  const cardParts = slice.split('data-uia="top10-card"');
  for (const part of cardParts.slice(1)) {
    const bgMatch = part.match(/background-image:\s*url\((https:\/\/dnm\.nflximg\.net\/[^)]+)\)/);
    const altMatch = part.match(/<img[^>]+alt="([^"]+)"/);
    const alt = altMatch ? decodeHtmlEntities(altMatch[1].trim()) : "";
    if (alt && bgMatch?.[1] && !imageByTitle.has(alt)) {
      imageByTitle.set(alt, bgMatch[1]);
    }
  }
  if (imageByTitle.size === 0) {
    for (const match of slice.matchAll(/<img[^>]+src="([^"]+)"[^>]*alt="([^"]*)"/g)) {
      const src = match[1];
      const alt = decodeHtmlEntities(match[2].trim());
      if (alt && src.startsWith("https://dnm.nflximg.net/") && !imageByTitle.has(alt)) {
        imageByTitle.set(alt, src);
      }
    }
  }

  const titles = [...slice.matchAll(/<button[^>]*>([^<]{2,80})<\/button>/g)]
    .map((m) => decodeHtmlEntities(m[1].trim()))
    .filter((t) => t && !["Top 10 Search", "English", "Tiếng Việt"].includes(t));

  return Array.from(new Set(titles))
    .slice(0, 10)
    .map((title) => ({
      title,
      imageUrl: imageByTitle.get(title) ?? null,
    }));
}

export const latestFilms = cache(async (category: NetflixCategory = "movies"): Promise<Topic[]> => {
  const externalUrl = category === "shows" ? NETFLIX_TOP10_TV_URL : NETFLIX_TOP10_URL;
  const label = category === "shows" ? "Shows" : "Movies";
  try {
    const entries = await fetchNetflixTop10(category);
    if (entries.length > 0) {
      return entries.map((entry, rank) => ({
        id: `film-netflix-${toSlug(entry.title)}`,
        title: entry.title,
        subtitle: `Top #${rank + 1} Netflix ${label}`,
        imageUrl: entry.imageUrl,
        externalUrl,
      }));
    }
  } catch (error) {
    console.error(`Netflix Top 10 (${category}) fetch failed, falling back to NguonC:`, error);
  }

  const { films } = await listFilms("");
  return films.slice(0, 10).map(filmTopic);
});

export async function searchDiscussionFilms(term: string) {
  const { films } = await listFilms(term);
  return films.slice(0, 12).map(filmTopic);
}

export const trendingSongs = cache(async (): Promise<Topic[]> => {
  const response = await fetch("https://rss.applemarketingtools.com/api/v2/vn/music/most-played/10/songs.json", {
    signal: AbortSignal.timeout(7000),
    next: { revalidate: 3600 },
  });
  if (!response.ok) throw new Error("Không thể tải bảng xếp hạng Apple Music.");
  const data = (await response.json()) as {
    feed?: { results?: Array<{ id: string; name: string; artistName: string; artworkUrl100?: string; url: string }> };
  };
  return (data.feed?.results ?? []).filter((song) =>
    /^\d{1,16}$/.test(song.id) && song.name && song.url?.startsWith("https://music.apple.com/")
  ).map((song) => ({
    id: `apple-${song.id}`,
    title: song.name,
    subtitle: song.artistName || null,
    imageUrl: song.artworkUrl100?.startsWith("https://") ? song.artworkUrl100 : null,
    externalUrl: song.url,
  }));
});

export const findTopic = cache(async (id: string): Promise<Topic | null> => {
  if (!validTopicId(id)) return null;
  try {
    const saved = await prisma.discussionTopic.findUnique({ where: { id } });
    if (saved) return saved;
  } catch (error) {
    console.error("Could not read saved discussion topic", error);
  }

  if (id.startsWith("film-nguonc-")) {
    const film = await findFilm(id.slice("film-nguonc-".length));
    return film ? filmTopic(film) : null;
  }
  if (id.startsWith("film-netflix-")) {
    const [movies, shows] = await Promise.all([latestFilms("movies"), latestFilms("shows")]);
    return [...movies, ...shows].find((film) => film.id === id) ?? null;
  }
  if (id.startsWith("film-")) return null;
  const [source, mediaId] = id.split("-");
  if (source === "spotify") {
    return spotifyTopic(await getSpotifyEmbed(`https://open.spotify.com/track/${mediaId}`));
  }
  const lookup = findItunesSong(mediaId);
  function requireTopic(topic: Topic | null | undefined) {
    if (!topic) throw new Error("Topic missing from source");
    return topic;
  }
  try {
    return await Promise.any([
      lookup.then(requireTopic),
      trendingSongs().then((songs) => requireTopic(songs.find((song) => song.id === id))),
    ]);
  } catch {
    return lookup;
  }
});
