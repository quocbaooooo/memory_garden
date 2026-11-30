import { prisma } from "./prisma";

export const FREE_TIER_LIMITS = {
  MAX_MEMORIES: 100,
  MAX_PLANTS: 3,
  MAX_SHARED_GARDENS: 1,
  MAX_MEDIA_PER_MEMORY: 10,
  MAX_IMAGE_BYTES: 5 * 1024 * 1024, // 5 MB
  MAX_STORAGE_BYTES: 1024 * 1024 * 1024, // 1 GB
} as const;

export interface UsageSummary {
  memoriesCount: number;
  plantsCount: number;
  sharedGardensCount: number;
  limits: typeof FREE_TIER_LIMITS;
  warnings: {
    memoriesLimitReached: boolean;
    plantsLimitReached: boolean;
    sharedGardensLimitReached: boolean;
  };
}

/**
 * Checks Free-tier usage for a user when creating new resources.
 * Per MVP spec: checked in code on creation, not hard-locked yet.
 */
export async function getUserFreeTierUsage(userId: string): Promise<UsageSummary> {
  const [memoriesCount, plantsCount, sharedGardensCount] = await Promise.all([
    prisma.memory.count({ where: { userId } }),
    prisma.plant.count({ where: { garden: { userId } } }),
    prisma.garden.count({
      where: {
        OR: [
          { userId, members: { some: {} } },
          { members: { some: { userId } } },
        ],
      },
    }),
  ]);

  return {
    memoriesCount,
    plantsCount,
    sharedGardensCount,
    limits: FREE_TIER_LIMITS,
    warnings: {
      memoriesLimitReached: memoriesCount >= FREE_TIER_LIMITS.MAX_MEMORIES,
      plantsLimitReached: plantsCount >= FREE_TIER_LIMITS.MAX_PLANTS,
      sharedGardensLimitReached:
        sharedGardensCount >= FREE_TIER_LIMITS.MAX_SHARED_GARDENS,
    },
  };
}
