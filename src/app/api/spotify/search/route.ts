import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

let cachedToken: { accessToken: string; expiresAt: number } | null = null;

async function getSpotifyToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.accessToken;
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("MISSING_SPOTIFY_KEYS");
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!res.ok) {
    throw new Error("SPOTIFY_AUTH_FAILED");
  }

  const data = (await res.json()) as {
    access_token: string;
    expires_in: number;
  };

  cachedToken = {
    accessToken: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  };

  return cachedToken.accessToken;
}

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập để tìm kiếm bài hát." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim();
    if (!q) {
      return NextResponse.json({ tracks: [] });
    }

    const token = await getSpotifyToken();
    const res = await fetch(
      `https://api.spotify.com/v1/search?type=track&market=VN&limit=8&q=${encodeURIComponent(q)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: "Spotify API không phản hồi." },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      tracks?: {
        items: Array<{
          id: string;
          name: string;
          artists: Array<{ name: string }>;
          album: { images: Array<{ url: string }> };
        }>;
      };
    };

    const tracks = (data.tracks?.items ?? []).map((item) => ({
      spotifyId: item.id,
      title: item.name,
      artist: item.artists.map((a) => a.name).join(", "),
      coverUrl: item.album.images[0]?.url ?? null,
    }));

    return NextResponse.json({ tracks });
  } catch (error) {
    if (error instanceof Error && error.message === "MISSING_SPOTIFY_KEYS") {
      return NextResponse.json(
        {
          error:
            "Tìm bằng tên chưa khả dụng. Bạn có thể chuyển sang Dán link Spotify.",
        },
        { status: 503 }
      );
    }
    console.error("Spotify search error:", error);
    return NextResponse.json(
      { error: "Không thể tìm kiếm bài hát trên Spotify." },
      { status: 500 }
    );
  }
}
