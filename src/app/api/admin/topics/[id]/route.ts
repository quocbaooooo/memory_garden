import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { DISCUSSION_FEED_TAG } from "@/lib/discussions";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Chỉ Admin mới có quyền ghim chủ đề." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await req.json()) as { isPinned?: boolean };
  if (typeof body.isPinned !== "boolean") {
    return NextResponse.json({ error: "Giá trị isPinned không hợp lệ." }, { status: 400 });
  }

  const topic = await prisma.discussionTopic.update({
    where: { id },
    data: { isPinned: body.isPinned },
    select: { id: true, isPinned: true },
  });

  revalidatePath("/discussions");
  revalidateTag(DISCUSSION_FEED_TAG);
  revalidatePath(`/discussions/${id}`);
  return NextResponse.json({ topic });
}
