import { describe, expect, it } from "vitest";
import { UNITS } from "@/lib/import/ingredient";
import type { Ingredient } from "@/lib/recipe/types";
import { formatAmount, formatClock, formatElapsed, formatMinutes, ordinal } from "./format";

const amount = (quantity: number | null, unit: string | null, portion?: number) =>
  formatAmount({ id: "a", name: "a", quantity, unit, token: { shape: "round", color: "" } } satisfies Ingredient, portion);

describe("formatAmount", () => {
  it("pluralises whole-word units above one", () => {
    expect(["clove", "slice", "cup", "can", "stalk", "head", "bunch", "pinch", "dash", "rice cup"].map((u) => amount(3, u))).toEqual([
      "3 cloves", "3 slices", "3 cups", "3 cans", "3 stalks", "3 heads", "3 bunches", "3 pinches", "3 dashes", "3 rice cups",
    ]);
    expect(amount(1.5, "cup")).toBe("1½ cups");
  });

  it("keeps the singular for one or less, after scaling and rounding", () => {
    expect([amount(1, "clove"), amount(0.5, "cup"), amount(1.02, "can"), amount(4, "clove", 0.25)]).toEqual([
      "1 clove", "½ cup", "1 can", "1 clove",
    ]);
  });

  it("never pluralises abbreviations, and leaves a unit that is already plural", () => {
    expect(["tbsp", "tsp", "oz", "lb", "g", "kg", "ml", "l", "cups"].map((u) => amount(2, u))).toEqual([
      "2 tbsp", "2 tsp", "2 oz", "2 lb", "2 g", "2 kg", "2 ml", "2 l", "2 cups",
    ]);
  });

  it("has a plural for every whole-word unit the parser can produce", () => {
    const unchanged = [...new Set(Object.values(UNITS)), "rice cup"].filter((unit) => amount(2, unit) === `2 ${unit}`);
    expect(unchanged).toEqual(["tsp", "tbsp", "g", "kg", "ml", "l", "oz", "lb"]);
    expect(amount(2, "knob")).toBe("2 knobs");
  });

  it("leaves out piece, which says nothing the name does not", () => {
    expect([amount(2, "piece"), amount(1, "piece"), amount(2, "pieces")]).toEqual(["2", "1", "2"]);
  });

  it("is empty without a quantity", () => {
    expect([amount(null, "clove"), amount(2, "clove", 0), amount(2, null)]).toEqual(["", "", "2"]);
  });
});

describe("formatElapsed", () => {
  it("counts up in minutes and seconds, adding hours only when needed", () => {
    expect(formatElapsed(0)).toBe("0:00");
    expect(formatElapsed(59_999)).toBe("0:59");
    expect(formatElapsed(372_000)).toBe("6:12");
    expect(formatElapsed(3_725_000)).toBe("1:02:05");
  });
});

describe("formatClock", () => {
  it("rounds up to the second, and reads h:mm:ss from an hour on", () => {
    expect([0, 1, 59_001, 850_000, 3_599_000, 3_599_001, 5_400_000, 86_400_000].map(formatClock)).toEqual([
      "0:00", "0:01", "1:00", "14:10", "59:59", "1:00:00", "1:30:00", "24:00:00",
    ]);
  });
});

describe("ordinal", () => {
  it("handles the irregular teens and the usual endings", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101, 111].map(ordinal)).toEqual([
      "1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "101st", "111th",
    ]);
  });
});

describe("formatMinutes", () => {
  it("switches to hours and pads the minutes", () => {
    expect([0, 27, 59, 60, 65, 139].map(formatMinutes)).toEqual(["0m", "27m", "59m", "1h 00m", "1h 05m", "2h 19m"]);
  });
});
