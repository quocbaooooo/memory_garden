import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { DISCUSSION_FEED_TAG } from "@/lib/discussions";
import { prisma } from "@/lib/prisma";

export async function DELETE(req: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Chỉ Admin mới có quyền xóa bình luận." }, { status: 403 });
  }

  const body = (await req.json()) as { type?: "memory" | "discussion"; id?: string };
  if (!body.id || (body.type !== "memory" && body.type !== "discussion")) {
    return NextResponse.json({ error: "Thông tin bình luận không hợp lệ." }, { status: 400 });
  }

  if (body.type === "memory") {
    const deleted = await prisma.comment.delete({
      where: { id: body.id },
      select: { memoryId: true },
    });
    revalidatePath(`/memories/${deleted.memoryId}`);
    return NextResponse.json({ deleted: true });
  }

  const deleted = await prisma.discussionComment.delete({
    where: { id: body.id },
    select: { topicId: true },
  });
  revalidatePath("/discussions");
  revalidateTag(DISCUSSION_FEED_TAG);
  revalidatePath(`/discussions/${deleted.topicId}`);
  return NextResponse.json({ deleted: true });
}
