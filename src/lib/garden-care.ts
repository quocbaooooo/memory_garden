import { prisma } from "./prisma";

export const WATER_COST = 10;
export const STREAK_BONUS_INTERVAL = 3;
export const STREAK_BONUS_POINTS = 10;

export type DailyTaskId = "checkin" | "memory" | "interact" | "discuss" | "share";
export type SeedQuestId = "water3" | "open1" | "song1";
export type SeedRarity = "Thường" | "Hiếm" | "Siêu hiếm";

export interface SeedItem {
  id: string;
  name: string;
  rarity: SeedRarity;
  icon: string;
  example: string;
  tone: string;
  moodFilter: string;
}

export const SEED_CATALOG: SeedItem[] = [
  { id: "huong_duong", name: "Hạt Hướng Dương", rarity: "Thường", icon: "🌻", example: "Tốt nghiệp cùng nhau", tone: "bg-amber-100", moodFilter: "VUI" },
  { id: "lavender", name: "Hạt Lavender", rarity: "Thường", icon: "🪻", example: "Một chiều bình yên", tone: "bg-violet-100", moodFilter: "BINH_YEN" },
  { id: "xuong_rong", name: "Hạt Xương Rồng", rarity: "Hiếm", icon: "🌵", example: "Những điều khó kể", tone: "bg-emerald-100", moodFilter: "all" },
  { id: "phao_hoa", name: "Hạt Pháo Hoa", rarity: "Hiếm", icon: "🎆", example: "Đêm giao thừa", tone: "bg-rose-100", moodFilter: "VUI" },
  { id: "mua", name: "Hạt Mưa", rarity: "Hiếm", icon: "🌧️", example: "Đà Lạt mùa mưa", tone: "bg-sky-100", moodFilter: "NHO" },
  { id: "sao_bang", name: "Hạt Sao Băng", rarity: "Siêu hiếm", icon: "🌠", example: "Sưu tầm đủ bộ sẽ mở khóa", tone: "bg-indigo-100", moodFilter: "all" },
];

export const BASE_SEED_IDS = SEED_CATALOG.filter((s) => s.id !== "sao_bang").map((s) => s.id);

export function parseCollectedSeeds(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (typeof val === "number" && Number.isFinite(val) && val > 0) {
      result[key] = Math.floor(val);
    }
  }
  return result;
}

export function rollBlindBoxSeed(): SeedItem {
  const r = Math.random();
  if (r < 0.29) return SEED_CATALOG[0]; // huong_duong (Thường)
  if (r < 0.58) return SEED_CATALOG[1]; // lavender (Thường)
  if (r < 0.70) return SEED_CATALOG[2]; // xuong_rong (Hiếm)
  if (r < 0.81) return SEED_CATALOG[3]; // phao_hoa (Hiếm)
  if (r < 0.92) return SEED_CATALOG[4]; // mua (Hiếm)
  return SEED_CATALOG[5]; // sao_bang (Siêu hiếm - 8%)
}

export interface DailyTaskStatus {
  id: DailyTaskId;
  title: string;
  description: string;
  points: number;
  claimed: boolean;
  eligible: boolean;
}

export interface SeedQuestStatus {
  id: SeedQuestId;
  title: string;
  description: string;
  progress: number;
  target: number;
  claimed: boolean;
  eligible: boolean;
}

export interface GardenCareState {
  waterPoints: number;
  totalWaterings: number;
  streakDays: number;
  lastWateredAt: string | null;
  wateredToday: boolean;
  wateringsToday: number;
  canCare: boolean;
  freeBoxAvailable: boolean;
  bonusBoxes: number;
  totalBoxesAvailable: number;
  collectedSeeds: Record<string, number>;
  uniqueCollectedCount: number;
  hasMeteorSeed: boolean;
  tasks: DailyTaskStatus[];
  seedQuests: SeedQuestStatus[];
  recentLogs: Array<{
    id: string;
    points: number;
    note: string | null;
    createdAt: string;
    userName: string;
  }>;
}

export function getVnDateKey(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function getPreviousVnDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d - 1));
  return utc.toISOString().slice(0, 10);
}

export function getVnDayRange(date = new Date()): { start: Date; end: Date } {
  const key = getVnDateKey(date);
  const start = new Date(`${key}T00:00:00+07:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

export async function getGardenCareState(
  gardenId: string,
  userId?: string
): Promise<GardenCareState | null> {
  const garden = await prisma.garden.findUnique({
    where: { id: gardenId },
    select: {
      id: true,
      userId: true,
      waterPoints: true,
      totalWaterings: true,
      streakDays: true,
      lastWateredAt: true,
      collectedSeeds: true,
      bonusBoxes: true,
      members: userId ? { where: { userId }, select: { userId: true } } : false,
    },
  });

  if (!garden) return null;

  const todayKey = getVnDateKey();
  const { start, end } = getVnDayRange();
  const canCare = Boolean(
    userId && (garden.userId === userId || (Array.isArray(garden.members) && garden.members.length > 0))
  );

  const [todayLogs, recentLogs, memoriesToday, commentsToday, reactionsToday, discussionsToday, songsToday] = await Promise.all([
    userId
      ? prisma.gardenWaterLog.findMany({
          where: {
            gardenId,
            userId,
            createdAt: { gte: start, lt: end },
          },
          select: { actionKey: true },
        })
      : Promise.resolve([]),
    prisma.gardenWaterLog.findMany({
      where: { gardenId },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { user: { select: { displayName: true } } },
    }),
    userId
      ? prisma.memory.count({
          where: {
            userId,
            plant: { gardenId },
            createdAt: { gte: start, lt: end },
          },
        })
      : Promise.resolve(0),
    userId
      ? prisma.comment.count({
          where: { userId, createdAt: { gte: start, lt: end } },
        })
      : Promise.resolve(0),
    userId
      ? prisma.reaction.count({
          where: { userId },
        })
      : Promise.resolve(0),
    userId
      ? prisma.discussionComment.count({
          where: { userId, createdAt: { gte: start, lt: end } },
        })
      : Promise.resolve(0),
    userId
      ? prisma.memorySong.count({
          where: {
            memory: {
              userId,
              createdAt: { gte: start, lt: end },
            },
          },
        })
      : Promise.resolve(0),
  ]);

  const claimedKeys = new Set(todayLogs.map((log) => log.actionKey));
  const wateringsToday = todayLogs.filter((log) => log.actionKey.startsWith(`water:${todayKey}:`)).length;
  const boxesOpenedToday = todayLogs.filter(
    (log) => log.actionKey === `box:free:${todayKey}` || log.actionKey.startsWith(`box:bonus:${todayKey}:`)
  ).length;
  const freeBoxAvailable = canCare && !claimedKeys.has(`box:free:${todayKey}`);

  const wateredToday = garden.lastWateredAt
    ? getVnDateKey(garden.lastWateredAt) === todayKey
    : false;

  const collectedSeeds = parseCollectedSeeds(garden.collectedSeeds);
  const uniqueCollectedCount = SEED_CATALOG.filter((s) => (collectedSeeds[s.id] ?? 0) > 0).length;

  const tasks: DailyTaskStatus[] = [
    {
      id: "checkin",
      title: "Điểm danh ghé vườn",
      description: "Ghé thăm khu vườn mỗi ngày để nhận nước mát.",
      points: 10,
      claimed: claimedKeys.has(`checkin:${todayKey}`),
      eligible: canCare,
    },
    {
      id: "memory",
      title: "Gieo một ký ức mới",
      description: "Tạo ít nhất 1 ký ức trong khu vườn hôm nay.",
      points: 15,
      claimed: claimedKeys.has(`memory:${todayKey}`),
      eligible: canCare && memoriesToday > 0,
    },
    {
      id: "interact",
      title: "Tương tác & kết nối",
      description: "Thả cảm xúc hoặc bình luận vào một ký ức.",
      points: 10,
      claimed: claimedKeys.has(`interact:${todayKey}`),
      eligible: canCare && (commentsToday > 0 || reactionsToday > 0),
    },
    {
      id: "discuss",
      title: "Thảo luận phim & nhạc",
      description: "Chia sẻ ít nhất 1 cảm nhận ở mục Thảo luận hôm nay.",
      points: 10,
      claimed: claimedKeys.has(`discuss:${todayKey}`),
      eligible: canCare && discussionsToday > 0,
    },
    {
      id: "share",
      title: "Chia sẻ khu vườn",
      description: "Sao chép liên kết khu vườn để lan tỏa kỷ niệm.",
      points: 5,
      claimed: claimedKeys.has(`share:${todayKey}`),
      eligible: canCare,
    },
  ];

  const seedQuests: SeedQuestStatus[] = [
    {
      id: "water3",
      title: "Tưới 3 lượt cho cây/vườn",
      description: "Chăm tưới khu vườn 3 lần trong hôm nay.",
      progress: Math.min(wateringsToday, 3),
      target: 3,
      claimed: claimedKeys.has(`quest_box:water3:${todayKey}`),
      eligible: canCare && wateringsToday >= 3,
    },
    {
      id: "open1",
      title: "Mở 1 hạt Blind Box",
      description: "Mở ít nhất 1 hạt giống bí ẩn hôm nay.",
      progress: Math.min(boxesOpenedToday, 1),
      target: 1,
      claimed: claimedKeys.has(`quest_box:open1:${todayKey}`),
      eligible: canCare && boxesOpenedToday >= 1,
    },
    {
      id: "song1",
      title: "Gắn 1 bài hát vào ký ức",
      description: "Thêm giai điệu Spotify vào một ký ức hôm nay.",
      progress: Math.min(songsToday, 1),
      target: 1,
      claimed: claimedKeys.has(`quest_box:song1:${todayKey}`),
      eligible: canCare && songsToday >= 1,
    },
  ];

  return {
    waterPoints: garden.waterPoints,
    totalWaterings: garden.totalWaterings,
    streakDays: garden.streakDays,
    lastWateredAt: garden.lastWateredAt ? garden.lastWateredAt.toISOString() : null,
    wateredToday,
    wateringsToday,
    canCare,
    freeBoxAvailable,
    bonusBoxes: garden.bonusBoxes,
    totalBoxesAvailable: (freeBoxAvailable ? 1 : 0) + garden.bonusBoxes,
    collectedSeeds,
    uniqueCollectedCount,
    hasMeteorSeed: (collectedSeeds.sao_bang ?? 0) > 0,
    tasks,
    seedQuests,
    recentLogs: recentLogs.map((log) => ({
      id: log.id,
      points: log.points,
      note: log.note,
      createdAt: log.createdAt.toISOString(),
      userName: log.user.displayName,
    })),
  };
}
