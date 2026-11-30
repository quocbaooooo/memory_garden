import "server-only";

type ItunesResult = {
  kind?: string;
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  trackViewUrl?: string;
  previewUrl?: string;
  artworkUrl100?: string;
};

async function loadSongs(endpoint: "search" | "lookup", parameters: Record<string, string>) {
  const url = new URL(`https://itunes.apple.com/${endpoint}`);
  url.search = new URLSearchParams({ country: "VN", ...parameters }).toString();
  const response = await fetch(url, {
    signal: AbortSignal.timeout(7000),
    next: { revalidate: endpoint === "lookup" ? 3600 : 300 },
  });
  if (!response.ok) throw new Error("Không thể tải dữ liệu từ iTunes.");

  const data = (await response.json()) as { results?: ItunesResult[] };
  return (data.results ?? []).flatMap(({ kind, trackId, trackName, artistName, collectionName, trackViewUrl, previewUrl, artworkUrl100 }) => {
    if (
      kind !== "song" || !trackId || !Number.isSafeInteger(trackId) ||
      !trackName || !trackViewUrl || !/^https:\/\/(?:music|itunes)\.apple\.com\//.test(trackViewUrl)
    ) return [];

    return [{
      id: `apple-${trackId}`,
      title: trackName,
      subtitle: [artistName, collectionName].filter(Boolean).join(" · ") || null,
      imageUrl: artworkUrl100 && /^https:\/\/[a-z0-9-]+\.mzstatic\.com\//i.test(artworkUrl100) ? artworkUrl100 : null,
      externalUrl: trackViewUrl,
      previewUrl: previewUrl && /^https:\/\/[a-z0-9-]+\.(?:itunes\.apple\.com|music\.apple\.com|mzstatic\.com)\//i.test(previewUrl) ? previewUrl : null,
    }];
  });
}

export async function searchItunesSongs(term: string) {
  return loadSongs("search", { term, media: "music", entity: "song", limit: "12" });
}

export async function findItunesSong(id: string) {
  return (await findItunesSongs([id])).find((song) => song.id === `apple-${id}`) ?? null;
}

export async function findItunesSongs(ids: string[]) {
  const validIds = [...new Set(ids.filter((id) => /^\d{1,16}$/.test(id)))];
  if (!validIds.length) return [];
  return loadSongs("lookup", { id: validIds.join(","), entity: "song" });
}
