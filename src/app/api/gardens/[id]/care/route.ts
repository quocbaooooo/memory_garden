import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  BASE_SEED_IDS,
  getGardenCareState,
  getPreviousVnDateKey,
  getVnDateKey,
  getVnDayRange,
  parseCollectedSeeds,
  rollBlindBoxSeed,
  STREAK_BONUS_INTERVAL,
  STREAK_BONUS_POINTS,
  WATER_COST,
  type DailyTaskId,
  type SeedQuestId,
} from "@/lib/garden-care";

const TASK_CONFIG: Record<DailyTaskId, { points: number; label: string }> = {
  checkin: { points: 10, label: "Điểm danh ghé vườn" },
  memory: { points: 15, label: "Gieo ký ức mới hôm nay" },
  interact: { points: 10, label: "Tương tác & kết nối" },
  discuss: { points: 10, label: "Thảo luận phim & nhạc" },
  share: { points: 5, label: "Chia sẻ khu vườn" },
};

async function requireGardenMember(gardenId: string, userId: string) {
  return prisma.garden.findFirst({
    where: {
      id: gardenId,
      OR: [{ userId }, { members: { some: { userId } } }],
    },
    select: {
      id: true,
      waterPoints: true,
      totalWaterings: true,
      streakDays: true,
      lastWateredAt: true,
      collectedSeeds: true,
      bonusBoxes: true,
    },
  });
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const [{ id }, session] = await Promise.all([params, auth()]);
  const care = await getGardenCareState(id, session?.user?.id);
  if (!care) {
    return NextResponse.json({ error: "Không tìm thấy khu vườn." }, { status: 404 });
  }
  return NextResponse.json({ care });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const [{ id: gardenId }, session] = await Promise.all([params, auth()]);
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Bạn cần đăng nhập để chăm sóc khu vườn." }, { status: 401 });
    }

    const garden = await requireGardenMember(gardenId, userId);
    if (!garden) {
      return NextResponse.json({ error: "Bạn không có quyền chăm sóc khu vườn này." }, { status: 403 });
    }

    const body = (await req.json()) as {
      action?: "claim" | "water" | "open_box" | "claim_quest";
      taskId?: DailyTaskId;
      questId?: SeedQuestId;
    };
    const todayKey = getVnDateKey();

    if (body.action === "claim") {
      const taskId = body.taskId;
      if (!taskId || !(taskId in TASK_CONFIG)) {
        return NextResponse.json({ error: "Nhiệm vụ không hợp lệ." }, { status: 400 });
      }

      if (taskId === "memory") {
        const { start, end } = getVnDayRange();
        const count = await prisma.memory.count({
          where: { userId, plant: { gardenId }, createdAt: { gte: start, lt: end } },
        });
        if (count === 0) {
          return NextResponse.json(
            { error: "Hãy gieo ít nhất 1 ký ức trong vườn hôm nay trước khi nhận thưởng." },
            { status: 400 }
          );
        }
      }

      if (taskId === "interact") {
        const { start, end } = getVnDayRange();
        const [comments, reactions] = await Promise.all([
          prisma.comment.count({ where: { userId, createdAt: { gte: start, lt: end } } }),
          prisma.reaction.count({ where: { userId } }),
        ]);
        if (comments === 0 && reactions === 0) {
          return NextResponse.json(
            { error: "Hãy thả cảm xúc hoặc bình luận vào một ký ức trước khi nhận thưởng." },
            { status: 400 }
          );
        }
      }

      if (taskId === "discuss") {
        const { start, end } = getVnDayRange();
        const discussions = await prisma.discussionComment.count({
          where: { userId, createdAt: { gte: start, lt: end } },
        });
        if (discussions === 0) {
          return NextResponse.json(
            { error: "Hãy chia sẻ ít nhất 1 cảm nhận ở mục Thảo luận phim & nhạc hôm nay." },
            { status: 400 }
          );
        }
      }

      const config = TASK_CONFIG[taskId];
      const actionKey = `${taskId}:${todayKey}`;

      try {
        await prisma.$transaction(async (tx) => {
          await tx.gardenWaterLog.create({
            data: {
              gardenId,
              userId,
              actionKey,
              points: config.points,
              note: config.label,
            },
          });
          await tx.garden.update({
            where: { id: gardenId },
            data: { waterPoints: { increment: config.points } },
          });
        });
      } catch (err: unknown) {
        const code = typeof err === "object" && err && "code" in err ? (err as { code?: string }).code : undefined;
        if (code === "P2002") {
          return NextResponse.json({ error: "Bạn đã nhận nước từ nhiệm vụ này hôm nay rồi." }, { status: 409 });
        }
        throw err;
      }

      const care = await getGardenCareState(gardenId, userId);
      return NextResponse.json({
        care,
        message: `+${config.points} 💧 từ "${config.label}"!`,
      });
    }

    if (body.action === "water") {
      const now = new Date();
      const lastKey = garden.lastWateredAt ? getVnDateKey(garden.lastWateredAt) : null;
      const wateredTodayAlready = lastKey === todayKey;
      const yesterdayKey = getPreviousVnDateKey(todayKey);

      const nextStreak = wateredTodayAlready
        ? Math.max(garden.streakDays, 1)
        : lastKey === yesterdayKey
          ? garden.streakDays + 1
          : 1;

      const bonusPoints =
        !wateredTodayAlready && nextStreak > 0 && nextStreak % STREAK_BONUS_INTERVAL === 0
          ? STREAK_BONUS_POINTS
          : 0;

      const result = await prisma.$transaction(async (tx) => {
        const updated = await tx.garden.updateMany({
          where: { id: gardenId, waterPoints: { gte: WATER_COST } },
          data: {
            waterPoints: { increment: bonusPoints - WATER_COST },
            totalWaterings: { increment: 1 },
            streakDays: nextStreak,
            lastWateredAt: now,
          },
        });
        if (updated.count === 0) return null;

        await tx.gardenWaterLog.create({
          data: {
            gardenId,
            userId,
            actionKey: `water:${todayKey}:${crypto.randomUUID()}`,
            points: -WATER_COST + bonusPoints,
            note: bonusPoints > 0
              ? `Tưới vườn & thưởng chuỗi ${nextStreak} ngày (+${bonusPoints} 💧)`
              : "Tưới nước cho khu vườn",
          },
        });

        return true;
      });

      if (!result) {
        return NextResponse.json(
          { error: `Cần ít nhất ${WATER_COST} điểm nước để tưới vườn. Hãy hoàn thành nhiệm vụ để tích lũy thêm!` },
          { status: 400 }
        );
      }

      const care = await getGardenCareState(gardenId, userId);
      const message =
        bonusPoints > 0
          ? `Đã tưới nước cho khu vườn! Đạt chuỗi ${nextStreak} ngày (+${bonusPoints} 💧 thưởng).`
          : "Đã tưới nước cho khu vườn! Cây cối thêm xanh tươi 🌱";
      return NextResponse.json({ care, bonusPoints, message });
    }

    if (body.action === "open_box") {
      const { start, end } = getVnDayRange();
      const freeKey = `box:free:${todayKey}`;
      const freeAlreadyUsed = await prisma.gardenWaterLog.findUnique({
        where: {
          gardenId_userId_actionKey: { gardenId, userId, actionKey: freeKey },
        },
        select: { id: true },
      });

      const useFree = !freeAlreadyUsed;
      if (!useFree && garden.bonusBoxes <= 0) {
        return NextResponse.json(
          { error: "Hết lượt mở Blind Box hôm nay. Hãy hoàn thành nhiệm vụ để nhận thêm lượt mở hạt!" },
          { status: 400 }
        );
      }

      const rolledSeed = rollBlindBoxSeed();
      let unlockedMeteorReward = false;

      try {
        await prisma.$transaction(async (tx) => {
          if (useFree) {
            await tx.gardenWaterLog.create({
              data: {
                gardenId,
                userId,
                actionKey: freeKey,
                points: 0,
                note: `Mở Blind Box miễn phí: ${rolledSeed.name}`,
              },
            });
          } else {
            const dec = await tx.garden.updateMany({
              where: { id: gardenId, bonusBoxes: { gte: 1 } },
              data: { bonusBoxes: { decrement: 1 } },
            });
            if (dec.count === 0) {
              throw new Error("NO_BONUS_BOX");
            }
            await tx.gardenWaterLog.create({
              data: {
                gardenId,
                userId,
                actionKey: `box:bonus:${todayKey}:${crypto.randomUUID()}`,
                points: 0,
                note: `Mở Blind Box thưởng: ${rolledSeed.name}`,
              },
            });
          }

          const fresh = await tx.garden.findUniqueOrThrow({
            where: { id: gardenId },
            select: { collectedSeeds: true },
          });
          const nextSeeds = parseCollectedSeeds(fresh.collectedSeeds);
          nextSeeds[rolledSeed.id] = (nextSeeds[rolledSeed.id] ?? 0) + 1;

          const hasAllBase = BASE_SEED_IDS.every((id) => (nextSeeds[id] ?? 0) > 0);
          if (hasAllBase && (nextSeeds.sao_bang ?? 0) === 0) {
            nextSeeds.sao_bang = 1;
            unlockedMeteorReward = true;
          }

          await tx.garden.update({
            where: { id: gardenId },
            data: { collectedSeeds: nextSeeds },
          });
        });
      } catch (err: unknown) {
        if (err instanceof Error && err.message === "NO_BONUS_BOX") {
          return NextResponse.json(
            { error: "Hết lượt mở Blind Box. Hãy hoàn thành nhiệm vụ để nhận thêm!" },
            { status: 400 }
          );
        }
        const code = typeof err === "object" && err && "code" in err ? (err as { code?: string }).code : undefined;
        if (code === "P2002") {
          return NextResponse.json({ error: "Lượt mở miễn phí hôm nay đã được dùng." }, { status: 409 });
        }
        throw err;
      }

      const care = await getGardenCareState(gardenId, userId);
      const message = unlockedMeteorReward
        ? `Mở được ${rolledSeed.icon} ${rolledSeed.name} (${rolledSeed.rarity}) và sưu tầm đủ bộ — Mở khóa thưởng 🌠 Hạt Sao Băng!`
        : `Chúc mừng! Bạn mở được ${rolledSeed.icon} ${rolledSeed.name} (${rolledSeed.rarity}).`;

      void start;
      void end;
      return NextResponse.json({ care, rolledSeed, unlockedMeteorReward, message });
    }

    if (body.action === "claim_quest") {
      const questId = body.questId;
      if (!questId || !["water3", "open1", "song1"].includes(questId)) {
        return NextResponse.json({ error: "Nhiệm vụ nhận hạt không hợp lệ." }, { status: 400 });
      }

      const { start, end } = getVnDayRange();
      if (questId === "water3") {
        const count = await prisma.gardenWaterLog.count({
          where: {
            gardenId,
            userId,
            actionKey: { startsWith: `water:${todayKey}:` },
          },
        });
        if (count < 3) {
          return NextResponse.json({ error: "Hãy tưới nước đủ 3 lượt hôm nay để nhận hạt." }, { status: 400 });
        }
      } else if (questId === "open1") {
        const count = await prisma.gardenWaterLog.count({
          where: {
            gardenId,
            userId,
            createdAt: { gte: start, lt: end },
            OR: [
              { actionKey: `box:free:${todayKey}` },
              { actionKey: { startsWith: `box:bonus:${todayKey}:` } },
            ],
          },
        });
        if (count < 1) {
          return NextResponse.json({ error: "Hãy mở ít nhất 1 hạt Blind Box hôm nay." }, { status: 400 });
        }
      } else if (questId === "song1") {
        const count = await prisma.memorySong.count({
          where: { memory: { userId, createdAt: { gte: start, lt: end } } },
        });
        if (count < 1) {
          return NextResponse.json({ error: "Hãy gắn 1 bài hát vào ký ức hôm nay trước nhé." }, { status: 400 });
        }
      }

      const questLabels: Record<SeedQuestId, string> = {
        water3: "Nhiệm vụ tưới 3 lượt",
        open1: "Nhiệm vụ mở 1 hạt",
        song1: "Nhiệm vụ gắn 1 bài hát",
      };

      try {
        await prisma.$transaction(async (tx) => {
          await tx.gardenWaterLog.create({
            data: {
              gardenId,
              userId,
              actionKey: `quest_box:${questId}:${todayKey}`,
              points: 0,
              note: `${questLabels[questId]} (+1 Blind Box)`,
            },
          });
          await tx.garden.update({
            where: { id: gardenId },
            data: { bonusBoxes: { increment: 1 } },
          });
        });
      } catch (err: unknown) {
        const code = typeof err === "object" && err && "code" in err ? (err as { code?: string }).code : undefined;
        if (code === "P2002") {
          return NextResponse.json({ error: "Bạn đã nhận lượt mở hạt từ nhiệm vụ này hôm nay rồi." }, { status: 409 });
        }
        throw err;
      }

      const care = await getGardenCareState(gardenId, userId);
      return NextResponse.json({
        care,
        message: `Đã nhận +1 lượt mở Blind Box từ "${questLabels[questId]}"! 🎁`,
      });
    }

    return NextResponse.json({ error: "Hành động không hợp lệ." }, { status: 400 });
  } catch (error) {
    console.error("POST /api/gardens/[id]/care error:", error);
    return NextResponse.json({ error: "Không thể cập nhật chăm sóc vườn." }, { status: 500 });
  }
}
