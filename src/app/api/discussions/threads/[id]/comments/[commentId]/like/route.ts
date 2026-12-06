import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { buildThreadVisibilityWhere } from "@/lib/discussion-threads";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string; commentId: string }> }
) {
  try {
    const { id, commentId } = await context.params;
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập để thả tim." },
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
        { error: "Bạn không có quyền tương tác với chủ đề này." },
        { status: 403 }
      );
    }

    const existing = await prisma.discussionThreadCommentLike.findUnique({
      where: { commentId_userId: { commentId, userId } },
    });

    if (existing) {
      await prisma.discussionThreadCommentLike.delete({
        where: { commentId_userId: { commentId, userId } },
      });
      return NextResponse.json({ liked: false });
    }

    await prisma.discussionThreadCommentLike.create({
      data: { commentId, userId },
    });

    return NextResponse.json({ liked: true }, { status: 201 });
  } catch (error) {
    console.error("POST thread comment like error:", error);
    return NextResponse.json(
      { error: "Không thể thả tim bình luận." },
      { status: 500 }
    );
  }
}
