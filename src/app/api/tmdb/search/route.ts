import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập để tìm kiếm phim." },
        { status: 401 }
      );
    }

    const apiKey = process.env.TMDB_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Chưa cấu hình TMDB_API_KEY trong .env.local." },
        { status: 503 }
      );
    }

    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim();
    if (!q) {
      return NextResponse.json({ films: [] });
    }

    const res = await fetch(
      `https://api.themoviedb.org/3/search/movie?api_key=${encodeURIComponent(
        apiKey
      )}&language=vi-VN&query=${encodeURIComponent(q)}&page=1`
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: "TMDB API không phản hồi." },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      results?: Array<{
        id: number;
        title: string;
        poster_path: string | null;
        release_date?: string;
        overview?: string;
      }>;
    };

    const films = (data.results ?? []).slice(0, 8).map((item) => ({
      tmdbId: String(item.id),
      title: item.title,
      posterUrl: item.poster_path
        ? `https://image.tmdb.org/t/p/w342${item.poster_path}`
        : null,
      year: item.release_date
        ? Number.parseInt(item.release_date.slice(0, 4), 10) || null
        : null,
      overview: item.overview ?? "",
    }));

    return NextResponse.json({ films });
  } catch (error) {
    console.error("TMDB search error:", error);
    return NextResponse.json(
      { error: "Không thể tìm kiếm phim trên TMDB." },
      { status: 500 }
    );
  }
}
