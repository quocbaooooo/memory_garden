import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { listPlantSpeciesWithCounts } from "@/lib/plant-species";
import { prisma } from "@/lib/prisma";

function normalizeCode(raw: string) {
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
}

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Chỉ Admin mới có quyền truy cập." }, { status: 403 });
  }
  const species = await listPlantSpeciesWithCounts();
  return NextResponse.json({ species });
}

export async function POST(req: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Chỉ Admin mới có quyền thêm giống cây." }, { status: 403 });
  }

  const body = (await req.json()) as {
    code?: string;
    label?: string;
    emoji?: string;
    accentClass?: string;
    description?: string;
  };

  const label = body.label?.trim() ?? "";
  const emoji = body.emoji?.trim() || "🌱";
  const description = body.description?.trim() ?? "";
  const code = normalizeCode(body.code?.trim() || label);

  if (!label || !code || !description) {
    return NextResponse.json(
      { error: "Vui lòng nhập đầy đủ tên giống cây và mô tả." },
      { status: 400 }
    );
  }

  try {
    await prisma.plantSpecies.create({
      data: {
        code,
        label,
        emoji,
        accentClass: body.accentClass?.trim() || "bg-emerald-100 text-emerald-900",
        description,
        isActive: true,
      },
    });
  } catch (err: unknown) {
    const errCode = typeof err === "object" && err && "code" in err ? (err as { code?: string }).code : undefined;
    if (errCode === "P2002") {
      return NextResponse.json({ error: `Mã giống cây "${code}" đã tồn tại.` }, { status: 409 });
    }
    throw err;
  }

  const species = await listPlantSpeciesWithCounts();
  return NextResponse.json({ species }, { status: 201 });
}
