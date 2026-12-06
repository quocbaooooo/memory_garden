import type { PlantType } from "@prisma/client";
import { prisma } from "./prisma";

export const DEFAULT_PLANT_SPECIES = [
  {
    code: "HUONG_DUONG",
    label: "Hướng dương",
    emoji: "🌻",
    accentClass: "bg-secondary-container/60 text-on-secondary-container",
    description: "Rực rỡ, ấm áp và đầy năng lượng tích cực",
    sortOrder: 1,
  },
  {
    code: "XUONG_RONG",
    label: "Xương rồng",
    emoji: "🌵",
    accentClass: "bg-primary-fixed/60 text-on-primary-fixed",
    description: "Bền bỉ vượt qua những ngày nhiều thử thách",
    sortOrder: 2,
  },
  {
    code: "LAVENDER",
    label: "Lavender",
    emoji: "🪻",
    accentClass: "bg-tertiary-fixed/80 text-on-tertiary-fixed",
    description: "Dịu dàng, hoài niệm và bình yên sâu lắng",
    sortOrder: 3,
  },
] as const;

export const CORE_PLANT_CODES = new Set<string>(["HUONG_DUONG", "XUONG_RONG", "LAVENDER"]);

export async function ensureDefaultPlantSpecies() {
  const count = await prisma.plantSpecies.count();
  if (count > 0) return;

  await prisma.plantSpecies.createMany({
    data: DEFAULT_PLANT_SPECIES.map((item) => ({ ...item })),
    skipDuplicates: true,
  });
}

export async function listPlantSpeciesWithCounts() {
  await ensureDefaultPlantSpecies();
  const [species, grouped] = await Promise.all([
    prisma.plantSpecies.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    prisma.plant.groupBy({
      by: ["type"],
      _count: { _all: true },
    }),
  ]);

  const counts = new Map<string, number>();
  for (const row of grouped) {
    counts.set(row.type as PlantType, row._count._all);
  }

  return species.map((item) => ({
    id: item.id,
    code: item.code,
    label: item.label,
    emoji: item.emoji,
    accentClass: item.accentClass,
    description: item.description,
    isActive: item.isActive,
    sortOrder: item.sortOrder,
    plantsCount: counts.get(item.code) ?? 0,
    isCore: CORE_PLANT_CODES.has(item.code),
  }));
}
