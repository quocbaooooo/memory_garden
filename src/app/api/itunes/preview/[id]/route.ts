import { findItunesSong } from "@/lib/itunes";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,16}$/.test(id)) return new Response(null, { status: 404 });

  try {
    const song = await findItunesSong(id);
    if (!song?.previewUrl) {
      return new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
    }

    return new Response(null, {
      status: 307,
      headers: {
        Location: song.previewUrl,
        "Cache-Control": "public, max-age=900, s-maxage=3600",
      },
    });
  } catch {
    return new Response(null, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
