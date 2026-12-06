import { NextResponse } from "next/server";
import type { Mood, Privacy, Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildMemoryVisibilityWhere } from "@/lib/privacy";
import { FREE_TIER_LIMITS, getUserFreeTierUsage } from "@/lib/limits";

const VALID_MOODS: Mood[] = ["VUI", "NHO", "BINH_YEN", "TU_HAO", "BUON_NHE"];
const VALID_PRIVACIES: Privacy[] = ["PRIVATE", "FRIENDS", "PUBLIC"];

export async function GET(req: Request) {
  try {
    const session = await auth();
    const viewerId = session?.user?.id ?? null;

    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope") ?? "mine";
    const plantId = searchParams.get("plantId");
    const mood = searchParams.get("mood") as Mood | null;
    const query = searchParams.get("q")?.trim();

    if ((scope === "mine" || scope === "on-this-day") && !viewerId) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập để xem ký ức cá nhân." },
        { status: 401 }
      );
    }

    const visibilityFilter = buildMemoryVisibilityWhere(viewerId);
    const andFilters: Prisma.MemoryWhereInput[] = [visibilityFilter];

    if (scope === "explore") {
      andFilters.push({ privacy: "PUBLIC" });
    } else if (scope === "mine" && viewerId) {
      andFilters.push({
        OR: [
          { userId: viewerId },
          {
            privacy: "FRIENDS",
            plant: {
              garden: {
                OR: [
                  { userId: viewerId },
                  { members: { some: { userId: viewerId } } },
                ],
              },
            },
          },
        ],
      });
    }

    if (plantId) {
      andFilters.push({ plantId });
    }

    if (mood && VALID_MOODS.includes(mood)) {
      andFilters.push({ mood });
    }

    if (query) {
      andFilters.push({
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { story: { contains: query, mode: "insensitive" } },
          { location: { contains: query, mode: "insensitive" } },
        ],
      });
    }

    const memories = await prisma.memory.findMany({
      where: { AND: andFilters },
      orderBy: [{ memoryDate: "desc" }, { createdAt: "desc" }],
      take: 60,
      include: {
        user: {
          select: { id: true, displayName: true, avatarUrl: true },
        },
        plant: {
          select: { id: true, name: true, type: true, gardenId: true },
        },
        media: { orderBy: { sortOrder: "asc" } },
        songs: true,
        films: true,
        people: true,
        _count: {
          select: { comments: true, reactions: true },
        },
      },
    });

    if (scope === "on-this-day") {
      const today = new Date();
      const month = today.getMonth();
      const day = today.getDate();

      const onThisDayMemories = memories.filter((m) => {
        const d = new Date(m.memoryDate);
        return d.getMonth() === month && d.getDate() === day;
      });

      return NextResponse.json({ memories: onThisDayMemories });
    }

    return NextResponse.json({ memories });
  } catch (error) {
    console.error("GET /api/memories error:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách ký ức." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập để gieo hạt ký ức." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as {
      plantId?: string;
      title?: string;
      story?: string;
      memoryDate?: string;
      unlockAt?: string | null;
      location?: string;
      mood?: Mood;
      privacy?: Privacy;
      media?: Array<{ fileUrl: string; fileType?: string; sortOrder?: number }>;
      songs?: Array<{
        spotifyId: string;
        title: string;
        artist: string;
        coverUrl?: string;
      }>;
      films?: Array<{
        filmId?: string;
        tmdbId?: string;
        title: string;
        posterUrl?: string;
        year?: number;
      }>;
      people?: Array<{ name: string }>;
    };

    const title = body.title?.trim() ?? "";
    const story = body.story?.trim() ?? "";
    const plantId = body.plantId?.trim() ?? "";
    const memoryDate = body.memoryDate ? new Date(body.memoryDate) : null;

    if (!plantId || !title || !story || !memoryDate || isNaN(memoryDate.getTime())) {
      return NextResponse.json(
        {
          error:
            "Vui lòng điền đầy đủ cây trồng, tiêu đề, ngày kỷ niệm và câu chuyện.",
        },
        { status: 400 }
      );
    }

    const films = (body.films ?? []).map((film) => {
      const id = film.filmId ?? film.tmdbId;
      return { ...film, storedId: typeof id === "string" ? id.trim() : "" };
    });
    if (films.some(({ storedId }) => !storedId)) {
      return NextResponse.json({ error: "Phim đính kèm thiếu mã định danh." }, { status: 400 });
    }

    const mediaList = body.media ?? [];
    if (mediaList.length > FREE_TIER_LIMITS.MAX_MEDIA_PER_MEMORY) {
      return NextResponse.json(
        {
          error: `Mỗi ký ức chỉ được tải lên tối đa ${FREE_TIER_LIMITS.MAX_MEDIA_PER_MEMORY} ảnh/video.`,
        },
        { status: 400 }
      );
    }

    // Verify user has access to the target plant's garden
    const plant = await prisma.plant.findFirst({
      where: {
        id: plantId,
        garden: {
          OR: [
            { userId },
            { members: { some: { userId } } },
          ],
        },
      },
      select: { id: true },
    });

    if (!plant) {
      return NextResponse.json(
        { error: "Bạn không có quyền gieo ký ức vào cây này." },
        { status: 403 }
      );
    }

    const mood: Mood =
      body.mood && VALID_MOODS.includes(body.mood) ? body.mood : "VUI";
    const privacy: Privacy =
      body.privacy && VALID_PRIVACIES.includes(body.privacy)
        ? body.privacy
        : "PRIVATE";

    const usage = await getUserFreeTierUsage(userId);

    let unlockAt: Date | null = null;
    if (body.unlockAt) {
      const parsedUnlock = new Date(body.unlockAt);
      if (Number.isNaN(parsedUnlock.getTime()) || parsedUnlock.getTime() <= Date.now()) {
        return NextResponse.json(
          { error: "Ngày mở khóa Hộp Thời Gian phải nằm trong tương lai." },
          { status: 400 }
        );
      }
      unlockAt = parsedUnlock;
    }

    const memory = await prisma.memory.create({
      data: {
        plantId,
        userId,
        title,
        story,
        memoryDate,
        unlockAt,
        location: body.location?.trim() || null,
        mood,
        privacy,
        media: mediaList.length
          ? {
              create: mediaList.map((m, idx) => ({
                fileUrl: m.fileUrl,
                fileType: m.fileType ?? "image",
                sortOrder: m.sortOrder ?? idx,
              })),
            }
          : undefined,
        songs: body.songs?.length
          ? {
              create: body.songs.map((s) => ({
                spotifyId: s.spotifyId,
                title: s.title,
                artist: s.artist,
                coverUrl: s.coverUrl ?? null,
              })),
            }
          : undefined,
        films: films.length
          ? {
              create: films.map((f) => ({
                // The existing column also holds namespaced IDs from Nguồn C.
                tmdbId: f.storedId,
                title: f.title,
                posterUrl: f.posterUrl ?? null,
                year: f.year ?? null,
              })),
            }
          : undefined,
        people: body.people?.length
          ? {
              create: body.people
                .filter((p) => p.name.trim())
                .map((p) => ({ name: p.name.trim() })),
            }
          : undefined,
      },
      include: {
        plant: true,
        media: true,
        songs: true,
        films: true,
        people: true,
      },
    });

    return NextResponse.json({ memory, usage }, { status: 201 });
  } catch (error) {
    console.error("POST /api/memories error:", error);
    return NextResponse.json(
      { error: "Không thể lưu ký ức mới." },
      { status: 500 }
    );
  }
}
