import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

/**
 * Builds a Prisma `where` clause enforcing Memory Garden privacy rules:
 * - PUBLIC: visible to everyone (including unauthenticated visitors)
 * - PRIVATE: visible only to the owner (userId)
 * - FRIENDS: visible to the owner + GardenMember of the garden containing the plant
 */
export function buildMemoryVisibilityWhere(
  viewerUserId?: string | null
): Prisma.MemoryWhereInput {
  if (!viewerUserId) {
    return { privacy: "PUBLIC" };
  }

  return {
    OR: [
      { privacy: "PUBLIC" },
      { userId: viewerUserId },
      {
        privacy: "FRIENDS",
        plant: {
          garden: {
            OR: [
              { userId: viewerUserId },
              { members: { some: { userId: viewerUserId } } },
            ],
          },
        },
      },
    ],
  };
}

/**
 * Checks whether `viewerUserId` is allowed to view a specific memory.
 */
export async function canViewMemory(
  memoryId: string,
  viewerUserId?: string | null
): Promise<boolean> {
  const memory = await prisma.memory.findFirst({
    where: {
      id: memoryId,
      ...buildMemoryVisibilityWhere(viewerUserId),
    },
    select: { id: true },
  });

  return memory !== null;
}
