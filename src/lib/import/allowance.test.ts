import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

process.env.DATABASE_URL = "postgresql://nickpeng@localhost:5432/cookbook_test";

const { prisma } = await import("@/lib/db/client");
const { takeReading } = await import("./allowance");

const reachable = await prisma.$queryRaw`select 1`.then(
  () => true,
  () => false,
);
if (!reachable) {
  console.warn("Skipping allowance integration tests: cookbook_test is unreachable.");
}

const viewer = (id: string, isGuest = false) => ({ id, name: null, email: null, isGuest });

describe.skipIf(!reachable)("takeReading", () => {
  let ada = "";
  let ben = "";

  beforeAll(async () => {
    const make = async () => (await prisma.user.create({ data: { email: `${randomUUID()}@test.local`, name: "Cook" } })).id;
    [ada, ben] = [await make(), await make()];
  });
  beforeEach(async () => {
    await prisma.paidReading.deleteMany({ where: { userId: { in: [ada, ben] } } });
  });
  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: [ada, ben] } } });
    await prisma.$disconnect();
  });

  it("refuses guests and people without an account, and counts nothing", async () => {
    for (const who of [null, viewer(ada, true)]) expect((await takeReading(who)).refused).toMatch(/logged in/);
    expect(await prisma.paidReading.count({ where: { userId: ada } })).toBe(0);
  });

  it("stops one person at their limit, even with every request at once", async () => {
    const limits = { person: 3, everyone: 1000 };
    const results = await Promise.all(Array.from({ length: 8 }, () => takeReading(viewer(ada), limits)));
    expect(results.filter((r) => !r.refused)).toHaveLength(3);
    expect(await takeReading(viewer(ben), limits)).toEqual({});
  });

  it("stops everyone at the limit for all", async () => {
    const limits = { person: 10, everyone: 2 };
    await takeReading(viewer(ada), limits);
    await takeReading(viewer(ada), limits);
    expect((await takeReading(viewer(ben), limits)).refused).toMatch(/used up/);
  });

  it("forgets a reading after 24 hours", async () => {
    const limits = { person: 1, everyone: 1000 };
    const hours = (n: number) => new Date(Date.now() - n * 60 * 60 * 1000);
    await prisma.paidReading.create({ data: { userId: ada, createdAt: hours(23) } });
    expect((await takeReading(viewer(ada), limits)).refused).toBeDefined();
    await prisma.paidReading.updateMany({ where: { userId: ada }, data: { createdAt: hours(25) } });
    expect(await takeReading(viewer(ada), limits)).toEqual({});
  });
});
