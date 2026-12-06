import { NextResponse } from "next/server";
import type { Mood, Privacy } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildMemoryVisibilityWhere } from "@/lib/privacy";
import { isMemoryLocked } from "@/lib/time-capsule";

const VALID_MOODS: Mood[] = ["VUI", "NHO", "BINH_YEN", "TU_HAO", "BUON_NHE"];
const VALID_PRIVACIES: Privacy[] = ["PRIVATE", "FRIENDS", "PUBLIC"];

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await auth();
    const viewerId = session?.user?.id ?? null;

    const memory = await prisma.memory.findFirst({
      where: {
        id,
        ...buildMemoryVisibilityWhere(viewerId),
      },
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
        comments: {
          orderBy: { createdAt: "asc" },
          include: {
            user: {
              select: { id: true, displayName: true, avatarUrl: true },
            },
          },
        },
        reactions: {
          include: {
            user: {
              select: { id: true, displayName: true },
            },
          },
        },
      },
    });

    if (!memory) {
      return NextResponse.json(
        { error: "Không tìm thấy ký ức hoặc bạn không có quyền xem." },
        { status: 404 }
      );
    }

    if (isMemoryLocked(memory.unlockAt)) {
      return NextResponse.json({
        memory: {
          ...memory,
          story: "",
          media: [],
          songs: [],
          films: [],
          people: [],
          comments: [],
          locked: true,
        },
      });
    }

    return NextResponse.json({ memory });
  } catch (error) {
    console.error("GET /api/memories/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể tải chi tiết ký ức." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Bạn cần đăng nhập." }, { status: 401 });
    }

    const existing = await prisma.memory.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy ký ức." },
        { status: 404 }
      );
    }

    const isAdmin = session.user.role === "ADMIN";
    if (existing.userId !== userId && !isAdmin) {
      return NextResponse.json(
        { error: "Chỉ chủ sở hữu mới có thể chỉnh sửa ký ức này." },
        { status: 403 }
      );
    }

    const body = (await req.json()) as {
      title?: string;
      story?: string;
      memoryDate?: string;
      location?: string | null;
      mood?: Mood;
      privacy?: Privacy;
      plantId?: string;
      isSample?: boolean;
      media?: Array<{ fileUrl?: string; fileType?: string }>;
    };

    if (body.media !== undefined && body.media.length > 10) {
      return NextResponse.json(
        { error: "Mỗi ký ức chỉ được lưu tối đa 10 ảnh/video." },
        { status: 400 }
      );
    }

    if (body.title !== undefined && !body.title.trim()) {
      return NextResponse.json(
        { error: "Tiêu đề ký ức không được để trống." },
        { status: 400 }
      );
    }

    if (body.story !== undefined && !body.story.trim()) {
      return NextResponse.json(
        { error: "Nội dung câu chuyện không được để trống." },
        { status: 400 }
      );
    }

    let nextPlantId: string | undefined;
    if (body.plantId) {
      const plant = await prisma.plant.findFirst({
        where: {
          id: body.plantId,
          garden: { OR: [{ userId }, { members: { some: { userId } } }] },
        },
        select: { id: true },
      });
      if (!plant) {
        return NextResponse.json(
          { error: "Không tìm thấy cây trồng hợp lệ." },
          { status: 400 }
        );
      }
      nextPlantId = plant.id;
    }

    const normalizedMedia = body.media !== undefined
      ? body.media
          .filter((item) => typeof item.fileUrl === "string" && item.fileUrl.trim().length > 0)
          .map((item, idx) => ({
            fileUrl: item.fileUrl!.trim(),
            fileType: item.fileType === "video" ? "video" : "image",
            sortOrder: idx,
          }))
      : undefined;

    const updated = await prisma.$transaction(async (tx) => {
      if (normalizedMedia !== undefined) {
        await tx.memoryMedia.deleteMany({ where: { memoryId: id } });
      }

      return tx.memory.update({
        where: { id },
        data: {
          title: body.title !== undefined ? body.title.trim() : undefined,
          story: body.story !== undefined ? body.story.trim() : undefined,
          memoryDate: body.memoryDate ? new Date(body.memoryDate) : undefined,
          location:
            body.location !== undefined
              ? body.location?.trim() || null
              : undefined,
          plantId: nextPlantId,
          mood:
            body.mood && VALID_MOODS.includes(body.mood) ? body.mood : undefined,
          privacy:
            body.privacy && VALID_PRIVACIES.includes(body.privacy)
              ? body.privacy
              : undefined,
          ...(isAdmin && typeof body.isSample === "boolean"
            ? { isSample: body.isSample }
            : {}),
          ...(normalizedMedia !== undefined && normalizedMedia.length > 0
            ? { media: { create: normalizedMedia } }
            : {}),
        },
        include: { media: { orderBy: { sortOrder: "asc" } } },
      });
    });

    return NextResponse.json({ memory: updated });
  } catch (error) {
    console.error("PATCH /api/memories/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật ký ức." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Bạn cần đăng nhập." }, { status: 401 });
    }

    const existing = await prisma.memory.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy ký ức." },
        { status: 404 }
      );
    }

    if (existing.userId !== userId && session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Chỉ chủ sở hữu mới có thể xóa ký ức này." },
        { status: 403 }
      );
    }

    await prisma.memory.delete({ where: { id } });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/memories/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể xóa ký ức." },
      { status: 500 }
    );
  }
}
