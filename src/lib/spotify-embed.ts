import "server-only";

type SpotifyEmbed = {
  spotifyId: string;
  title: string;
  artist: string;
  coverUrl: string | null;
};

export class SpotifyEmbedError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

function trackId(url: URL) {
  if (url.origin !== "https://open.spotify.com") return null;
  return url.pathname.match(/^\/(?:intl-[a-z-]+\/)?(?:embed\/)?track\/([A-Za-z0-9]{22})\/?$/i)?.[1] ?? null;
}

export async function getSpotifyEmbed(input: string): Promise<SpotifyEmbed> {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new SpotifyEmbedError("Hãy dán một link bài hát Spotify hợp lệ.", 400);
  }

  const id = trackId(url);
  const shortLink = url.origin === "https://spotify.link" && /^\/[a-z0-9]+\/?$/i.test(url.pathname);
  if (!id && !shortLink) {
    throw new SpotifyEmbedError("Hãy dùng link Chia sẻ hoặc Embed của một bài hát Spotify.", 400);
  }

  const endpoint = new URL("https://open.spotify.com/oembed");
  endpoint.searchParams.set("url", id ? `https://open.spotify.com/track/${id}` : url.origin + url.pathname);
  const response = await fetch(endpoint, {
    signal: AbortSignal.timeout(7000),
    redirect: "error",
    next: { revalidate: 3600 },
  });
  if (response.status === 404) {
    throw new SpotifyEmbedError("Spotify không tìm thấy bài hát này.", 404);
  }
  if (!response.ok) {
    throw new SpotifyEmbedError("Spotify đang không phản hồi. Hãy thử lại sau.", 502);
  }

  const data = (await response.json()) as {
    title?: string;
    author_name?: string;
    thumbnail_url?: string;
    html?: string;
  };
  const embedUrl = data.html?.match(/\bsrc=["'](https:\/\/open\.spotify\.com\/embed\/[^"']+)["']/)?.[1];
  const spotifyId = embedUrl ? trackId(new URL(embedUrl)) : null;
  if (!spotifyId || (id && id !== spotifyId) || !data.title?.trim()) {
    throw new SpotifyEmbedError("Link này không trỏ đến một bài hát có thể nhúng.", 422);
  }

  return {
    spotifyId,
    title: data.title,
    artist: data.author_name ?? "",
    coverUrl: /^https:\/\/(?:i\.scdn\.co|image-cdn-(?:ak|fa)\.spotifycdn\.com)\/image\//i.test(data.thumbnail_url ?? "")
      ? data.thumbnail_url ?? null
      : null,
  };
}
