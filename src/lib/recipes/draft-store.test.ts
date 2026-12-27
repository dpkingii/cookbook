import { describe, expect, it } from "vitest";
import { parseDraft } from "./draft-store";
import { blankStep, blankTimer, emptyForm } from "./form";

describe("parseDraft", () => {
  it("brings back what was kept", () => {
    const form = { ...emptyForm(), title: "Noodles", steps: [{ ...blankStep(), text: "Boil.", timers: [blankTimer()] }] };
    const draft = { form, warnings: ["Check the salt"] };
    expect(parseDraft(JSON.stringify(draft))).toEqual(draft);
  });

  it.each([null, "", "not json", "{}", "null", JSON.stringify({ form: { ...emptyForm(), steps: [{}] }, warnings: [] })])("ignores %j", (raw) => {
    expect(parseDraft(raw)).toBeNull();
  });
});
