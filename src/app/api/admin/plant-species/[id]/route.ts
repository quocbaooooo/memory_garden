import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { CORE_PLANT_CODES, listPlantSpeciesWithCounts } from "@/lib/plant-species";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Chỉ Admin mới có quyền chỉnh sửa giống cây." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await req.json()) as {
    label?: string;
    emoji?: string;
    accentClass?: string;
    description?: string;
    isActive?: boolean;
  };

  await prisma.plantSpecies.update({
    where: { id },
    data: {
      label: body.label !== undefined ? body.label.trim() : undefined,
      emoji: body.emoji !== undefined ? body.emoji.trim() || "🌱" : undefined,
      accentClass: body.accentClass !== undefined ? body.accentClass.trim() : undefined,
      description: body.description !== undefined ? body.description.trim() : undefined,
      isActive: typeof body.isActive === "boolean" ? body.isActive : undefined,
    },
  });

  const species = await listPlantSpeciesWithCounts();
  return NextResponse.json({ species });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Chỉ Admin mới có quyền xóa giống cây." }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.plantSpecies.findUnique({
    where: { id },
    select: { id: true, code: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy giống cây." }, { status: 404 });
  }

  if (CORE_PLANT_CODES.has(existing.code)) {
    return NextResponse.json(
      { error: "Không thể xóa giống cây mặc định của hệ thống (bạn có thể ẩn nó thay vì xóa)." },
      { status: 400 }
    );
  }

  await prisma.plantSpecies.delete({ where: { id } });
  const species = await listPlantSpeciesWithCounts();
  return NextResponse.json({ species });
}
