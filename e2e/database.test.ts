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
});
