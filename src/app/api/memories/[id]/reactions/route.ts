import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canViewMemory } from "@/lib/privacy";

const ALLOWED_EMOJIS = ["🌱", "☀️", "💛", "🌿", "🥹", "❤️", "✨", "🫶", "🔥", "🌸"];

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
        { error: "Bạn cần đăng nhập để thả cảm xúc." },
        { status: 401 }
      );
    }

    const allowed = await canViewMemory(id, userId);
    if (!allowed) {
      return NextResponse.json(
        { error: "Bạn không có quyền tương tác với ký ức này." },
        { status: 403 }
      );
    }

    const body = (await req.json()) as { emoji?: string };
    const emoji = body.emoji?.trim() ?? "🌱";
    if (!ALLOWED_EMOJIS.includes(emoji)) {
      return NextResponse.json(
        { error: "Emoji không hợp lệ." },
        { status: 400 }
      );
    }

    const existing = await prisma.reaction.findUnique({
      where: {
        memoryId_userId_emoji: {
          memoryId: id,
          userId,
          emoji,
        },
      },
    });

    if (existing) {
      await prisma.reaction.delete({ where: { id: existing.id } });
      return NextResponse.json({ active: false, emoji });
    }

    await prisma.reaction.create({
      data: {
        memoryId: id,
        userId,
        emoji,
      },
    });

    return NextResponse.json({ active: true, emoji }, { status: 201 });
  } catch (error) {
    console.error("POST /api/memories/[id]/reactions error:", error);
    return NextResponse.json(
      { error: "Không thể thả cảm xúc." },
      { status: 500 }
    );
  }
}
