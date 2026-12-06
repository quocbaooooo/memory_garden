import { NextResponse } from "next/server";
import type { DiscussionMediaType, DiscussionVisibility } from "@prisma/client";
import { auth, ensureUserDefaultGarden } from "@/lib/auth";
import {
  buildThreadVisibilityWhere,
  THREAD_MOODS,
  type ThreadMoodKey,
} from "@/lib/discussion-threads";
import { prisma } from "@/lib/prisma";

const VALID_MEDIA_TYPES: DiscussionMediaType[] = ["SONG", "FILM", "YOUTUBE"];
const VALID_VISIBILITIES: DiscussionVisibility[] = ["SHARED_GARDEN", "PUBLIC"];

export async function GET() {
  try {
    const session = await auth();
    const viewerId = session?.user?.id ?? null;

    const threads = await prisma.discussionThread.findMany({
      where: buildThreadVisibilityWhere(viewerId),
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        user: { select: { id: true, displayName: true, avatarUrl: true } },
        _count: { select: { comments: true } },
      },
    });

    return NextResponse.json({ threads });
  } catch (error) {
    console.error("GET /api/discussions/threads error:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách chủ đề." },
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
        { error: "Bạn cần đăng nhập để mở chủ đề." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as {
      mediaType?: DiscussionMediaType;
      mediaRefId?: string;
      mediaTitle?: string;
      mediaSubtitle?: string | null;
      mediaImageUrl?: string | null;
      mediaExternalUrl?: string;
      mediaPreviewUrl?: string | null;
      title?: string;
      story?: string;
      mood?: string;
      visibility?: DiscussionVisibility;
    };

    const mediaType = body.mediaType;
    if (!mediaType || !VALID_MEDIA_TYPES.includes(mediaType)) {
      return NextResponse.json(
        { error: "Vui lòng chọn nội dung hợp lệ ở Bước 1." },
        { status: 400 }
      );
    }

    const mediaRefId = body.mediaRefId?.trim() ?? "";
    const mediaTitle = body.mediaTitle?.trim() ?? "";
    const mediaExternalUrl = body.mediaExternalUrl?.trim() ?? "";
    if (!mediaRefId || !mediaTitle || !mediaExternalUrl) {
      return NextResponse.json(
        { error: "Thiếu thông tin bài hát, phim hoặc link YouTube." },
        { status: 400 }
      );
    }

    const title = body.title?.trim() ?? "";
    const story = body.story?.trim() ?? "";
    if (!title) {
      return NextResponse.json(
        { error: "Vui lòng nhập tiêu đề chủ đề." },
        { status: 400 }
      );
    }

    if (story.length < 20) {
      return NextResponse.json(
        { error: "Cảm nghĩ cần có tối thiểu 20 ký tự nhé." },
        { status: 400 }
      );
    }

    const mood: ThreadMoodKey =
      body.mood && body.mood in THREAD_MOODS
        ? (body.mood as ThreadMoodKey)
        : "VUI_VE";

    const visibility: DiscussionVisibility =
      body.visibility && VALID_VISIBILITIES.includes(body.visibility)
        ? body.visibility
        : "SHARED_GARDEN";

    let gardenId: string | null = null;
    if (visibility === "SHARED_GARDEN") {
      await ensureUserDefaultGarden(userId);
      const garden = await prisma.garden.findFirst({
        where: {
          OR: [{ userId }, { members: { some: { userId } } }],
        },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      });
      gardenId = garden?.id ?? null;
    }

    const thread = await prisma.discussionThread.create({
      data: {
        userId,
        gardenId,
        mediaType,
        mediaRefId,
        mediaTitle,
        mediaSubtitle: body.mediaSubtitle?.trim() || null,
        mediaImageUrl: body.mediaImageUrl?.trim() || null,
        mediaExternalUrl,
        mediaPreviewUrl: body.mediaPreviewUrl?.trim() || null,
        title: title.slice(0, 160),
        story,
        mood,
        visibility,
      },
      include: {
        user: { select: { id: true, displayName: true, avatarUrl: true } },
      },
    });

    return NextResponse.json({ thread }, { status: 201 });
  } catch (error) {
    console.error("POST /api/discussions/threads error:", error);
    return NextResponse.json(
      { error: "Không thể đăng chủ đề lúc này." },
      { status: 500 }
    );
  }
}
