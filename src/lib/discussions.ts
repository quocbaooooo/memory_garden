import "server-only";
import { cache } from "react";
import { findItunesSong } from "@/lib/itunes";
import { prisma } from "@/lib/prisma";
import { getSpotifyEmbed } from "@/lib/spotify-embed";
import { findFilm, listFilms, nguonCSlugPattern } from "@/lib/nguonc";

export const MUSIC_CHART_URL = "https://music.apple.com/vn/playlist/top-100-vietnam/pl.550110ec6feb4ae0aff364bcde6d1372";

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
  return /^(?:(?:film|apple)-\d{1,16}|spotify-[a-zA-Z0-9]{22})$/.test(id);
}

export async function latestFilms() {
  const { films } = await listFilms("");
  return films.slice(0, 6).map(filmTopic);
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
  if (id.startsWith("film-")) return null;
  const [source, mediaId] = id.split("-");
  if (source === "spotify") {
    return spotifyTopic(await getSpotifyEmbed(`https://open.spotify.com/track/${mediaId}`));
  }
  const [lookup, chart] = await Promise.allSettled([findItunesSong(mediaId), trendingSongs()]);
  const chartSong = chart.status === "fulfilled" ? chart.value.find((song) => song.id === id) : null;
  if (chartSong) return chartSong;
  if (lookup.status === "rejected") throw lookup.reason;
  return lookup.value;
});
