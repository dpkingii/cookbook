import { prisma } from "@/lib/db/client";
import type { Viewer } from "@/lib/auth/viewer";

/** Readings by the paid model in any 24 hours. The one for everyone holds even when one person makes many accounts. */
export const DAILY_READINGS = { person: 5, everyone: 25 };

/** Any fixed number, the same for every reading, so they are counted one at a time. */
const LOCK = 7_301_001;

/** Counts one paid reading, or says why there is none, as a note for the person importing. */
export async function takeReading(viewer: Viewer | null, limits = DAILY_READINGS): Promise<{ refused?: string }> {
  if (!viewer || viewer.isGuest) return { refused: "Recipes are read in more detail when you are logged in. Check the steps and timers of this one" };
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`select pg_advisory_xact_lock(${LOCK})`;
    const recent = { createdAt: { gt: new Date(Date.now() - 24 * 60 * 60 * 1000) } };
    const mine = await tx.paidReading.count({ where: { ...recent, userId: viewer.id } });
    const all = await tx.paidReading.count({ where: recent });
    if (mine >= limits.person || all >= limits.everyone) {
      return { refused: "Today's detailed readings are used up, so this recipe got a simpler one. Check its steps and timers" };
    }
    await tx.paidReading.create({ data: { userId: viewer.id } });
    return {};
  });
}
