import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { assertE2eDatabase, dropE2eDatabase, e2eDatabaseUrl } from "./database";

describe("the end-to-end database", () => {
  it("is cookbook_e2e on the local server the app uses", () => {
    expect(e2eDatabaseUrl("postgresql://me:pw@localhost:5433/cookbook_dev?schema=public")).toBe(
      "postgresql://me:pw@localhost:5433/cookbook_e2e",
    );
  });

  it("is never on another host", () => {
    expect(() => e2eDatabaseUrl("postgresql://me@db.example.com/cookbook_dev")).toThrow(/only touch cookbook_e2e/);
    expect(() => assertE2eDatabase("postgresql://me@localhost/cookbook_e2e?host=db.example.com")).toThrow();
  });

  it("is not dropped under any other name", async () => {
    for (const name of ["cookbook_dev", "cookbook_test", "cookbook_e2e_2", ""]) {
      await expect(dropE2eDatabase(`postgresql://me@localhost:1/${name}`)).rejects.toThrow(/only touch cookbook_e2e/);
    }
  });

  it.each(["DOTENV_OVERRIDE", "DOTENV_CONFIG_OVERRIDE"])("is not swapped for the one in .env.local when %s is set", (variable) => {
    const folder = mkdtempSync(join(tmpdir(), "e2e-env-"));
    try {
      writeFileSync(join(folder, ".env.local"), "DATABASE_URL=postgresql://me@localhost:1/from_file\n");
      const script = `
        await import(${JSON.stringify(resolve("prisma.config.ts"))});
        const { localDatabaseUrl } = await import(${JSON.stringify(resolve("e2e/database.ts"))});
        console.log(process.env.DATABASE_URL, localDatabaseUrl());`;
      const url = "postgresql://me@localhost:1/cookbook_e2e";
      const out = execFileSync(process.execPath, ["--import", import.meta.resolve("tsx"), "--input-type=module", "-e", script], {
        cwd: folder,
        env: { ...process.env, DATABASE_URL: url, [variable]: "true" },
        encoding: "utf8",
      });
      expect(out.trim()).toBe(`${url} ${url}`);
    } finally {
      rmSync(folder, { recursive: true });
    }
  });
});
