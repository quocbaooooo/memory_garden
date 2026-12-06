import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { buildThreadVisibilityWhere } from "@/lib/discussion-threads";
import { prisma } from "@/lib/prisma";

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

    const thread = await prisma.discussionThread.findFirst({
      where: {
        id,
        ...buildThreadVisibilityWhere(userId),
      },
      select: { id: true },
    });

    if (!thread) {
      return NextResponse.json(
        { error: "Bạn không có quyền bình luận trên chủ đề này." },
        { status: 403 }
      );
    }

    const body = (await req.json()) as { content?: string; parentId?: string };
    const content = body.content?.trim() ?? "";
    if (!content) {
      return NextResponse.json(
        { error: "Nội dung bình luận không được để trống." },
        { status: 400 }
      );
    }

    let parentId: string | null = null;
    if (body.parentId) {
      const parent = await prisma.discussionThreadComment.findFirst({
        where: { id: body.parentId, threadId: id },
        select: { id: true },
      });
      if (parent) parentId = parent.id;
    }

    const comment = await prisma.discussionThreadComment.create({
      data: {
        threadId: id,
        userId,
        parentId,
        content: content.slice(0, 1000),
      },
      include: {
        user: { select: { id: true, displayName: true, avatarUrl: true } },
        likes: { select: { userId: true } },
      },
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    console.error("POST thread comment error:", error);
    return NextResponse.json(
      { error: "Không thể gửi bình luận." },
      { status: 500 }
    );
  }
}
