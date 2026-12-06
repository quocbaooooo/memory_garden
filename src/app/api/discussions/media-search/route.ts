import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { searchDiscussionFilms } from "@/lib/discussions";
import { searchItunesSongs } from "@/lib/itunes";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Bạn cần đăng nhập để tìm kiếm." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") === "FILM" ? "FILM" : "SONG";
  const q = searchParams.get("q")?.trim() ?? "";

  if (!q) {
    return NextResponse.json({ items: [] });
  }

  try {
    if (type === "FILM") {
      const films = await searchDiscussionFilms(q);
      return NextResponse.json({
        items: films.slice(0, 8).map((f) => ({
          mediaType: "FILM" as const,
          mediaRefId: f.id,
          mediaTitle: f.title,
          mediaSubtitle: f.subtitle,
          mediaImageUrl: f.imageUrl,
          mediaExternalUrl: f.externalUrl,
          mediaPreviewUrl: null,
        })),
      });
    }

    const songs = await searchItunesSongs(q);
    return NextResponse.json({
      items: songs.slice(0, 8).map((s) => ({
        mediaType: "SONG" as const,
        mediaRefId: s.id,
        mediaTitle: s.title,
        mediaSubtitle: s.subtitle,
        mediaImageUrl: s.imageUrl,
        mediaExternalUrl: s.externalUrl,
        mediaPreviewUrl: s.previewUrl ?? null,
      })),
    });
  } catch (error) {
    console.error("Discussion media search error:", error);
    return NextResponse.json(
      { error: "Không thể tìm kiếm lúc này. Bạn có thể dán link trực tiếp nhé!" },
      { status: 502 }
    );
  }
}
