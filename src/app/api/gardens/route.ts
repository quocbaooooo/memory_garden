import { NextResponse } from "next/server";
import type { PlantType } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserFreeTierUsage } from "@/lib/limits";

const VALID_PLANT_TYPES: PlantType[] = [
  "HUONG_DUONG",
  "XUONG_RONG",
  "LAVENDER",
];

export async function GET() {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập để xem khu vườn." },
        { status: 401 }
      );
    }

    const [gardens, usage] = await Promise.all([
      prisma.garden.findMany({
        where: {
          OR: [{ userId }, { members: { some: { userId } } }],
        },
        orderBy: { createdAt: "asc" },
        include: {
          user: {
            select: { id: true, displayName: true, email: true },
          },
          plants: {
            orderBy: { createdAt: "asc" },
            include: {
              _count: {
                select: {
                  memories: {
                    where: {
                      OR: [
                        { userId },
                        { privacy: "FRIENDS" },
                        { privacy: "PUBLIC" },
                      ],
                    },
                  },
                },
              },
            },
          },
          members: {
            include: {
              user: {
                select: { id: true, displayName: true, email: true },
              },
            },
          },
        },
      }),
      getUserFreeTierUsage(userId),
    ]);

    return NextResponse.json({ gardens, usage });
  } catch (error) {
    console.error("GET /api/gardens error:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách vườn." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as {
      action?: "create_garden" | "create_plant" | "invite_member";
      gardenId?: string;
      name?: string;
      theme?: string;
      isPublic?: boolean;
      plantType?: PlantType;
      memberEmail?: string;
    };

    const action = body.action ?? "create_plant";
    const usage = await getUserFreeTierUsage(userId);

    if (action === "create_garden") {
      const name = body.name?.trim() || "Vườn mới của tôi";
      const garden = await prisma.garden.create({
        data: {
          userId,
          name,
          theme: body.theme ?? "default",
          isPublic: Boolean(body.isPublic),
        },
        include: { plants: true },
      });

      return NextResponse.json({ garden, usage }, { status: 201 });
    }

    if (action === "invite_member") {
      const gardenId = body.gardenId;
      const memberEmail = body.memberEmail?.trim().toLowerCase();
      if (!gardenId || !memberEmail) {
        return NextResponse.json(
          { error: "Thiếu thông tin vườn hoặc email bạn bè." },
          { status: 400 }
        );
      }

      const garden = await prisma.garden.findFirst({
        where: { id: gardenId, userId },
        select: { id: true },
      });
      if (!garden) {
        return NextResponse.json(
          { error: "Chỉ chủ vườn mới có thể mời thành viên." },
          { status: 403 }
        );
      }

      const targetUser = await prisma.user.findUnique({
        where: { email: memberEmail },
        select: { id: true, displayName: true, email: true },
      });
      if (!targetUser) {
        return NextResponse.json(
          { error: "Không tìm thấy người dùng với email này." },
          { status: 404 }
        );
      }

      await prisma.gardenMember.upsert({
        where: {
          gardenId_userId: { gardenId, userId: targetUser.id },
        },
        update: {},
        create: {
          gardenId,
          userId: targetUser.id,
          role: "member",
        },
      });

      return NextResponse.json({ member: targetUser, usage }, { status: 201 });
    }

    // Default: create_plant
    const gardenId = body.gardenId;
    const plantName = body.name?.trim() ?? "";
    const plantType: PlantType =
      body.plantType && VALID_PLANT_TYPES.includes(body.plantType)
        ? body.plantType
        : "HUONG_DUONG";

    if (!gardenId || !plantName) {
      return NextResponse.json(
        { error: "Vui lòng chọn vườn và nhập tên cây." },
        { status: 400 }
      );
    }

    const garden = await prisma.garden.findFirst({
      where: {
        id: gardenId,
        OR: [{ userId }, { members: { some: { userId } } }],
      },
      select: { id: true },
    });

    if (!garden) {
      return NextResponse.json(
        { error: "Bạn không có quyền thêm cây vào vườn này." },
        { status: 403 }
      );
    }

    const plant = await prisma.plant.create({
      data: {
        gardenId,
        type: plantType,
        name: plantName,
      },
    });

    return NextResponse.json({ plant, usage }, { status: 201 });
  } catch (error) {
    console.error("POST /api/gardens error:", error);
    return NextResponse.json(
      { error: "Không thể thực hiện thao tác trên vườn." },
      { status: 500 }
    );
  }
}
