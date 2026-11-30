import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canViewMemory } from "@/lib/privacy";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập để bình luận." },
        { status: 401 }
      );
    }

    const allowed = await canViewMemory(id, userId);
    if (!allowed) {
      return NextResponse.json(
        { error: "Bạn không có quyền bình luận trên ký ức này." },
        { status: 403 }
      );
    }

    const body = (await req.json()) as { content?: string };
    const content = body.content?.trim() ?? "";
    if (!content) {
      return NextResponse.json(
        { error: "Nội dung bình luận không được để trống." },
        { status: 400 }
      );
    }

    const comment = await prisma.comment.create({
      data: {
        memoryId: id,
        userId,
        content,
      },
      include: {
        user: {
          select: { id: true, displayName: true, avatarUrl: true },
        },
      },
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    console.error("POST /api/memories/[id]/comments error:", error);
    return NextResponse.json(
      { error: "Không thể gửi bình luận." },
      { status: 500 }
    );
  }
}
