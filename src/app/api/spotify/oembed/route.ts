import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSpotifyEmbed, SpotifyEmbedError } from "@/lib/spotify-embed";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Hãy đăng nhập để gắn bài hát." }, { status: 401 });
  }

  const url = new URL(req.url).searchParams.get("url") ?? "";
  if (!url || url.length > 2048) {
    return NextResponse.json({ error: "Hãy dán một link bài hát Spotify hợp lệ." }, { status: 400 });
  }

  try {
    return NextResponse.json({ track: await getSpotifyEmbed(url) });
  } catch (error) {
    if (error instanceof SpotifyEmbedError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Không thể kết nối với Spotify. Hãy thử lại sau." }, { status: 502 });
  }
}
