import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { extractYouTubeVideoId } from "@/lib/discussion-threads";
import { getSpotifyEmbed, SpotifyEmbedError } from "@/lib/spotify-embed";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Bạn cần đăng nhập." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as { url?: string };
    const rawUrl = body.url?.trim() ?? "";
    if (!rawUrl || rawUrl.length > 2048) {
      return NextResponse.json(
        { error: "Không lấy được thông tin, kiểm tra lại link nhé" },
        { status: 400 }
      );
    }

    // 1. Try YouTube
    const videoId = extractYouTubeVideoId(rawUrl);
    if (videoId) {
      const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(
          watchUrl
        )}&format=json`,
        { signal: AbortSignal.timeout(7000) }
      );

      if (!oembedRes.ok) {
        return NextResponse.json(
          { error: "Không lấy được thông tin, kiểm tra lại link nhé" },
          { status: 422 }
        );
      }

      const data = (await oembedRes.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };

      if (!data.title) {
        return NextResponse.json(
          { error: "Không lấy được thông tin, kiểm tra lại link nhé" },
          { status: 422 }
        );
      }

      return NextResponse.json({
        item: {
          mediaType: "YOUTUBE" as const,
          mediaRefId: `youtube-${videoId}`,
          mediaTitle: data.title,
          mediaSubtitle: data.author_name ? `YouTube · ${data.author_name}` : "YouTube",
          mediaImageUrl:
            data.thumbnail_url ?? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          mediaExternalUrl: watchUrl,
          mediaPreviewUrl: videoId,
        },
      });
    }

    // 2. Try Spotify fallback
    if (rawUrl.includes("spotify.com")) {
      try {
        const track = await getSpotifyEmbed(rawUrl);
        return NextResponse.json({
          item: {
            mediaType: "SONG" as const,
            mediaRefId: `spotify-${track.spotifyId}`,
            mediaTitle: track.title,
            mediaSubtitle: track.artist || "Spotify",
            mediaImageUrl: track.coverUrl,
            mediaExternalUrl: `https://open.spotify.com/track/${track.spotifyId}`,
            mediaPreviewUrl: track.spotifyId,
          },
        });
      } catch (err) {
        if (err instanceof SpotifyEmbedError) {
          return NextResponse.json(
            { error: "Không lấy được thông tin, kiểm tra lại link nhé" },
            { status: 422 }
          );
        }
      }
    }

    return NextResponse.json(
      { error: "Không lấy được thông tin, kiểm tra lại link nhé" },
      { status: 422 }
    );
  } catch {
    return NextResponse.json(
      { error: "Không lấy được thông tin, kiểm tra lại link nhé" },
      { status: 500 }
    );
  }
}
