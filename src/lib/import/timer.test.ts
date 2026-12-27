import { describe, expect, it } from "vitest";
import { detectDelayedTimer, detectTimer, parseDuration } from "./timer";
import type { Technique } from "@/lib/recipe/types";

describe("detectTimer seconds and mode", () => {
  const cases: [string, Technique, number | undefined, "stay" | "background" | undefined][] = [
    ["Simmer the sauce for 8–10 minutes.", "simmer", 540, "background"],
    ["Simmer for 8-10 minutes", "simmer", 540, "background"],
    ["Cook about 1 hour.", "bake", 3600, "background"],
    ["Cook for 1 1/2 hours.", "simmer", 5400, "background"],
    ["Stir-fry for 30 seconds.", "fry", 30, "stay"],
    ["Sear 20-30 seconds per side.", "sear", 25, "stay"],
    ["Stir-fry for 2 minutes.", "fry", 120, "stay"],
    ["Stir-fry for 5 minutes.", "fry", 300, "background"],
    ["Boil for 2 minutes.", "boil", 120, "background"],
    ["Marinate overnight.", "marinate", 28800, "background"],
    ["Let the pork marinate overnight, or at least for around 6 to 8 hours.", "marinate", 25200, "background"],
    ["Let it rest for half an hour.", "rest", 1800, "background"],
    ["Chill for an hour.", "chill", 3600, "background"],
    ["Fry for a minute.", "fry", 60, "stay"],
    ["Rest 5 min.", "rest", 300, "background"],
    ["Bake at 180°C for 20 mins.", "bake", 1200, "background"],
    ["Knead for 1 to 2 minutes.", "knead", 90, "stay"],
    ["Cook for 1.5 hours.", "simmer", 5400, "background"],
    ["Whisk for 30 seconds to 1 minute.", "whisk", 45, "stay"],
    ["Leave it for a couple of minutes.", "rest", 120, "background"],
    ["Cook for 2 minutes, then flip and cook for 1 minute.", "saute", 120, "stay"],
    ["Cook for 1 minute and a half.", "simmer", 90, "background"],
    ["Leave it covered for 2 additional minutes.", "simmer", 120, "background"],
    ["Simmer on low for 1 hour 15 minutes until tender.", "simmer", 4500, "background"],
    ["Roast for 1 hour and 20 minutes.", "roast", 4800, "background"],
    ["Bake for 1 hr, 10 mins.", "bake", 4200, "background"],
    ["Bake 1h 30m.", "bake", 5400, "background"],
    ["Bake for 1h30.", "bake", 5400, "background"],
    ["Braise for an hour and fifteen minutes.", "simmer", 4500, "background"],
    ["Braise for an hour and a quarter.", "simmer", 4500, "background"],
    ["Braise for one and a half hours.", "simmer", 5400, "background"],
    ["Boil for 2 minutes 30 seconds.", "boil", 150, "background"],
    ["Roast for 1 hour to 1 hour 30 minutes.", "roast", 4500, "background"],
    ["Roast for 1 hour 15 minutes to 1 hour 45 minutes.", "roast", 5400, "background"],
    ["Chill for 1 hour, 10 minutes before serving take it out.", "chill", 3600, "background"],
    ["Blanch for 4 to 5 minutes. As soon as the water bubbles again, drain.", "boil", 270, "background"],
    ["Toss for about 1 minute as the wok heats up.", "fry", 60, "stay"],
    ["Fry for 2 minutes. A second later, flip.", "fry", 120, "stay"],
    ["Bake for 1 hr. 10 min.", "bake", 4200, "background"],
    ["Bake for forty-five minutes.", "bake", 2700, "background"],
    ["Bake for twenty five minutes.", "bake", 1500, "background"],
    ["Rest for twelve minutes.", "rest", 720, "background"],
    ["Rest for 2h.", "rest", 7200, "background"],
    ["Prepare a 30-minute meal.", "chop", undefined, undefined],
    ["Chop the onion.", "chop", undefined, undefined],
    ["Baste every 5 minutes.", "roast", undefined, undefined],
    ["Do not marinate for more than 24 hours.", "marinate", undefined, undefined],
    ["Heat the oven to 350°F.", "bake", undefined, undefined],
    ["Rinse the pieces a second time and drain.", "drain", undefined, undefined],
    ["Take a second to smell the steam, then serve.", "plate", undefined, undefined],
    ["Add another ladle of oil, then a second ladle.", "fry", undefined, undefined],
    ["Count to one second, then flip.", "fry", undefined, undefined],
    ["Hold it under the tap for a second.", "fry", undefined, undefined],
    ["Stir-fry for 5 seconds.", "fry", undefined, undefined],
    ["Stir for 5-10 seconds.", "fry", undefined, undefined],
    ["Stir-fry for 10 seconds.", "fry", 10, "stay"],
    ["Lower the heat in the last minute of cooking.", "fry", undefined, undefined],
    ["After 10 seconds, lower the heat.", "fry", undefined, undefined],
    ["Cook for 3 minutes. After 1 minute, stir.", "fry", 180, "stay"],
    ["Stir-fry, then lower the heat after ~10-15 sec and keep going.", "fry", undefined, undefined],
    ["Fry the garlic for 20 seconds and lower the heat after 10 seconds.", "fry", 20, "stay"],
    ["After 2 minutes of frying, flip the pieces.", "fry", undefined, undefined],
  ];
  it.each(cases)("%s", (text, technique, seconds, mode) => {
    const t = detectTimer(text, technique);
    expect(t?.seconds).toBe(seconds);
    expect(t?.mode).toBe(mode);
  });
});

describe("detectTimer label", () => {
  const cases: [string, Technique, string][] = [
    ["Simmer the sauce for 10 minutes.", "simmer", "Sauce simmering"],
    ["Roast for 15 minutes, then baste.", "roast", "Roast"],
    ["Stir-fry the beef for 1 minute.", "fry", "Beef frying"],
    ["Let the char siu cool for 5 minutes before cutting into it.", "rest", "Char siu resting"],
    ["Bake for 30 minutes.", "bake", "Bake"],
    ["Baste with the pork marinade and bake for 15 minutes.", "bake", "Bake"],
    ["Marinate the chicken overnight.", "marinate", "Chicken marinating"],
    ["Cook the rice in a large pot of boiling water for 12 minutes.", "boil", "Rice boiling"],
  ];
  it.each(cases)("%s", (text, technique, label) => {
    expect(detectTimer(text, technique)?.label).toBe(label);
  });

  it("keeps labels short", () => {
    const t = detectTimer("Simmer the extraordinarily long named mushroom reduction for 10 minutes.", "simmer");
    expect(t!.label.length).toBeLessThanOrEqual(24);
  });
});

describe("parseDuration", () => {
  it("handles ISO-8601 durations", () => {
    expect(parseDuration("PT25M")).toBe(25);
    expect(parseDuration("PT1H30M")).toBe(90);
    expect(parseDuration("P1DT2H")).toBe(26 * 60);
    expect(parseDuration("PT45S")).toBe(1);
    expect(parseDuration("nonsense")).toBeNull();
    expect(parseDuration(undefined)).toBeNull();
  });
});

describe("detectDelayedTimer", () => {
  it("reads how long the previous step runs before this one's action", () => {
    expect(detectDelayedTimer("After 2 minutes, flip the steaks.", "sear")).toMatchObject({ seconds: 120, mode: "stay" });
    expect(detectDelayedTimer("After 30 minutes of baking, remove the ribs.", "bake")).toMatchObject({ seconds: 1800, mode: "background" });
  });

  it("ignores durations that are not delays and delays under ten seconds", () => {
    expect(detectDelayedTimer("Fry for 2 minutes.", "fry")).toBeUndefined();
    expect(detectDelayedTimer("After 5 seconds, stir.", "fry")).toBeUndefined();
  });
});
