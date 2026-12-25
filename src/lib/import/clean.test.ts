import { describe, expect, it } from "vitest";
import { cleanText } from "./clean";

describe("cleanText", () => {
  it("strips zero-width characters", () => {
    expect(cleanText("green beans​ - Cut off the ends.﻿")).toBe("green beans - Cut off the ends.");
  });
});
