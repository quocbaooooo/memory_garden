import "server-only";

const origin = "https://phim.nguonc.com";
export const nguonCSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type NguonCMovie = {
  slug?: string;
  name?: string;
  original_name?: string;
  description?: string;
  year?: string | number | null;
  poster_url?: string;
  poster_url_webp?: string;
  thumb_url?: string;
  thumb_url_webp?: string;
};

export class NguonCError extends Error {
  constructor(message: string, public readonly status: number, public readonly upstreamStatus?: number) {
    super(message);
  }
}

function mapFilm(movie: NguonCMovie) {
  const title = movie.name?.trim();
  if (!title || !movie.slug || movie.slug.length > 240 || !nguonCSlugPattern.test(movie.slug)) return null;

  const posterUrl = [movie.poster_url_webp, movie.poster_url, movie.thumb_url_webp, movie.thumb_url]
    .find((url) => url?.startsWith("https://img.nguonc.com/")) ?? null;
  const year = String(movie.year ?? "");
  return {
    filmId: `nguonc:${movie.slug}`,
    slug: movie.slug,
    title,
    originalTitle: movie.original_name?.trim(),
    posterUrl,
    year: /^\d{4}$/.test(year) ? Number(year) : null,
    overview: movie.description?.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim() ?? "",
    externalUrl: `${origin}/phim/${movie.slug}`,
  };
}

async function request<T>(path: string, params?: URLSearchParams) {
  const url = new URL(`/api/${path}`, origin);
  if (params) url.search = params.toString();

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
    next: { revalidate: path === "films/search" ? 300 : 900 },
  });

  if (response.status === 404) throw new NguonCError("Không tìm thấy phim trên Nguồn C.", 404);
  if (response.status === 429) throw new NguonCError("Nguồn C đang giới hạn lượt truy cập. Hãy thử lại sau.", 429);
  if (!response.ok) throw new NguonCError("Không tải được dữ liệu phim từ Nguồn C.", 502, response.status);
  return response.json() as Promise<T>;
}

export async function listFilms(query: string, page = 1) {
  const params = new URLSearchParams({ page: String(page) });
  if (query) params.set("keyword", query);
  const data = await request<{
    status: string;
    items?: NguonCMovie[];
    paginate?: { total_page?: number };
  }>(query ? "films/search" : "films/phim-moi-cap-nhat", params);
  if (data.status !== "success" || !Array.isArray(data.items)) {
    throw new NguonCError("Nguồn C trả về danh sách phim không hợp lệ.", 502);
  }

  const films = data.items.map(mapFilm).filter((film) => film !== null);
  const total = data.paginate?.total_page;
  return { films, totalPages: typeof total === "number" && Number.isSafeInteger(total) && total >= 0 ? total : page };
}

export async function findFilm(slug: string) {
  if (slug.length > 240 || !nguonCSlugPattern.test(slug)) return null;
  const data = await request<{ status: string; movie?: NguonCMovie }>(`film/${slug}`);
  if (data.status !== "success" || !data.movie) {
    throw new NguonCError("Nguồn C trả về thông tin phim không hợp lệ.", 502);
  }
  return mapFilm(data.movie);
}
