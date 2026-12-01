import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Chỉ Admin mới có quyền thao tác." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await req.json()) as { role?: string; isBanned?: boolean };

  if (id === session.user.id) {
    if (body.role && body.role !== "ADMIN") {
      return NextResponse.json({ error: "Không thể tự hạ quyền Admin của chính mình." }, { status: 400 });
    }
    if (body.isBanned === true) {
      return NextResponse.json({ error: "Không thể tự khóa tài khoản của chính mình." }, { status: 400 });
    }
  }

  const nextRole = body.role === "ADMIN" || body.role === "USER" ? body.role : undefined;
  const nextBanned = typeof body.isBanned === "boolean" ? body.isBanned : undefined;

  const updated = await prisma.user.update({
    where: { id },
    data: {
      role: nextRole,
      isBanned: nextBanned,
    },
    select: {
      id: true,
      email: true,
      displayName: true,
      role: true,
      isBanned: true,
    },
  });

  return NextResponse.json({ user: updated });
}
