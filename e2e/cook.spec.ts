import { expect, test, type Locator, type Page } from "@playwright/test";

const PLATE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGN4FmUDRAwQCgAsRgXx6yQjjQAAAABJRU5ErkJggg==",
  "base64",
);

// Every guest signs in, and one address may only do that a few times in ten seconds, so each test comes from its own.
test.beforeEach(({ context }) =>
  context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 256)).join(".")}` }),
);

async function startPomodoro(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: /Garlic & Basil Pomodoro/ }).first().click();
  await page.getByRole("link", { name: "Start cooking" }).click();
  await page.getByRole("button", { name: /^Start cooking/ }).click();
  await expect(page.getByText("Step 1 of 10")).toBeVisible();
}

type OwnStep = { text: string; timers: [name: string, minutes: number][] };

/** Signs up a member and writes a recipe in the editor. Teardown deletes both. */
async function writeOwnRecipe(page: Page, step: OwnStep) {
  await page.goto("/signup");
  await page.getByLabel(/name/i).fill("E2E Cook");
  await page.getByLabel(/email/i).fill(`e2e-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`);
  await page.getByLabel(/password/i).fill("e2e-only-password-1");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/recipes/new");
  await page.getByLabel("Recipe text").fill("E2E Timers\n\nIngredients\n200 g spaghetti\n\nInstructions\n1. Stir the spaghetti.\n2. Plate the spaghetti.");
  await page.getByRole("button", { name: "Turn into steps" }).click();
  const editor = page.getByRole("form", { name: "New recipe" });
  await editor.getByRole("button", { name: /Stir the spaghetti/ }).click();
  await editor.getByLabel("What to do").fill(step.text);
  for (const [n, [name, minutes]] of step.timers.entries()) {
    await editor.getByRole("button", { name: "Add a timer to step 1" }).click();
    await editor.getByLabel(`Minutes, timer ${n + 1}`).fill(String(minutes));
    await editor.getByLabel(`Name, timer ${n + 1}`).fill(name);
  }
  await editor.getByRole("button", { name: "Back to the recipe" }).click();
  await editor.getByRole("button", { name: "Save recipe" }).click();
  await expect(page.getByRole("link", { name: "Start cooking" })).toBeVisible();
}

async function startOwnRecipe(page: Page, step: OwnStep) {
  await writeOwnRecipe(page, step);
  await page.getByRole("link", { name: "Start cooking" }).click();
  await page.getByRole("button", { name: /^Start cooking/ }).click();
  await expect(page.getByText("Step 1 of 2")).toBeVisible();
}

const timesUp = (page: Page) => page.getByRole("log", { name: "Finished timers" });

async function addTimer(page: Page, length: string) {
  await page.getByRole("button", { name: "Add a timer" }).click();
  await page.getByRole("dialog", { name: "Add a timer" }).getByRole("button", { name: length, exact: true }).click();
}

test("a guest cooks a recipe end to end and a reload resumes mid-cook", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await page.getByRole("link", { name: /Garlic & Basil Pomodoro/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Garlic & Basil Pomodoro" })).toBeVisible();
  await page.getByRole("link", { name: "Start cooking" }).click();

  await expect(page.getByRole("heading", { name: "Get everything out first." })).toBeVisible();
  await page.getByRole("button", { name: /yellow onion/ }).click();
  await expect(page.getByRole("button", { name: /yellow onion/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /^Start cooking/ }).click();

  await expect(page.getByText("Step 1 of 10")).toBeVisible();
  await page.getByRole("button", { name: "Start Water to a boil" }).click();
  await expect(page.getByRole("button", { name: "Cancel Water to a boil" })).toBeVisible();
  await page.getByRole("button", { name: /^Next step/ }).click();
  await expect(page.getByText("Step 2 of 10")).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Timers" })).toContainText("Water to a boil");

  await page.reload();
  await expect(page.getByText("Step 2 of 10")).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Timers" })).toContainText("Water to a boil");

  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("Step 3 of 10")).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByText("Step 2 of 10")).toBeVisible();

  for (let step = 2; step < 10; step++) {
    await page.getByRole("button", { name: /^(Next step|Skip ahead anyway)/ }).click();
    await expect(page.getByText(`Step ${step + 1} of 10`)).toBeVisible();
  }
  await page.getByRole("button", { name: "Done cooking" }).click();

  await expect(page.getByRole("heading", { name: "Take a photo of your plate." })).toBeVisible();
  await page.getByLabel("Photo of your dish").setInputFiles({ name: "plate.png", mimeType: "image/png", buffer: PLATE });
  await expect(page.getByRole("img", { name: "Your Garlic & Basil Pomodoro" })).toBeVisible();
  await page.getByRole("button", { name: "Use this photo" }).click();

  await page.getByRole("radio", { name: /Really good/ }).click();
  await page.getByLabel("One note for next time").fill("More basil.");
  await page.getByRole("button", { name: "Save this cook" }).click();
  await expect(page.getByRole("dialog", { name: /^Water to a boil still has/ })).toBeVisible();
  await page.getByRole("button", { name: "Finish anyway" }).click();
  await expect(page.getByText("Session logged")).toBeVisible();
  await expect(page.getByText("Photo saved")).toBeVisible();
  await expect(page.getByText(/reads as a walkthrough/)).toBeVisible();
  await page.getByRole("link", { name: "Done", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole("link", { name: "Profile", exact: true }).click();
  await page.getByRole("link", { name: /^History/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("What you have cooked");
  await expect(page.getByText("Garlic & Basil Pomodoro")).toBeVisible();
  await expect(page.getByText("More basil.")).toBeVisible();

  await page.getByRole("link", { name: "Garlic & Basil Pomodoro" }).click();
  const photo = page.getByRole("img", { name: "Your Garlic & Basil Pomodoro" });
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(2);
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("No photo of this one yet.")).toBeVisible();
  await page.getByRole("link", { name: "All history" }).click();
  await expect(page.getByText("More basil.")).toBeVisible();
  await expect(page.locator("main img")).toHaveCount(0);
  await page.getByRole("link", { name: "Garlic & Basil Pomodoro" }).click();
  await expect(page.getByText("No photo of this one yet.")).toBeVisible();
  await page.getByLabel("Photo of your dish").setInputFiles({ name: "plate.png", mimeType: "image/png", buffer: PLATE });
  await expect(photo).toBeVisible();
});

test("several timers run at once, survive a reload, and a finished one waits for Got it", async ({ page }) => {
  await page.clock.install();
  await startPomodoro(page);
  const timers = page.getByRole("complementary", { name: "Timers" });
  await timers.getByRole("button", { name: "Start Water to a boil" }).click();

  const add = page.getByRole("button", { name: "Add a timer" });
  const sheet = page.getByRole("dialog", { name: "Add a timer" });
  await add.click();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(add).toBeFocused();
  await expect(page.getByText("Step 1 of 10")).toBeVisible();

  // Faster than a person could reopen the sheet, this would pass for the second half of a double tap.
  await page.clock.runFor(1000);
  await addTimer(page, "1 min");
  await expect(add).toBeFocused();
  await addTimer(page, "5 min");
  await expect(timers.getByRole("timer")).toHaveCount(3);
  await expect(timers.getByRole("timer", { name: "1 min timer time left" })).toBeVisible();
  await expect(timers.getByRole("timer", { name: "5 min timer time left" })).toBeVisible();
  await page.reload();
  await expect(timers.getByRole("timer")).toHaveCount(3);

  await page.clock.fastForward(61_000);
  const ready = timers.getByRole("button", { name: /^1 min timer Time's up/ });
  await expect(ready).toContainText("Got it");
  await expect(timesUp(page)).toHaveText("Time's up: 1 min timer");
  await expect(timers.getByRole("timer")).toHaveCount(2);
  await ready.press("Enter");
  await expect(ready).toHaveCount(0);
  await expect(add).toBeFocused();

  await page.clock.fastForward(8 * 60_000);
  await timers.getByRole("button", { name: "Got it: Water to a boil" }).dblclick();
  await expect(timers.getByRole("button", { name: "Run Water to a boil again" })).toBeVisible();
  await expect(timers.getByRole("timer")).toHaveCount(0);
});

test.describe("quick and double taps", () => {
  const card = (page: Page, minutes: number) => page.getByRole("button", { name: new RegExp(`^${minutes} min timer Time's up`) });

  async function finish(page: Page, ...minutes: number[]) {
    await page.clock.install();
    await startPomodoro(page);
    for (const m of minutes) await addTimer(page, `${m} min`);
    await page.clock.fastForward(Math.max(...minutes) * 60_000 + 1000);
    for (const m of minutes) await expect(card(page, m)).toBeVisible();
  }

  test("two taps on different cards in quick succession dismiss both", async ({ page }) => {
    await finish(page, 1, 3, 5, 10);
    const spots = await Promise.all([1, 3].map(async (m) => (await card(page, m).boundingBox())!));
    // Right then left, so neither card has moved when it is tapped.
    for (const { x, y, width, height } of spots.reverse()) await page.mouse.click(x + width / 2, y + height / 2);
    await expect(card(page, 1)).toHaveCount(0);
    await expect(card(page, 3)).toHaveCount(0);
    await expect(card(page, 5)).toBeVisible();
  });

  test("a double tap dismisses one card, not the one that slides into its place", async ({ page }) => {
    await finish(page, 1, 3, 5, 10);
    const before = (await card(page, 1).boundingBox())!;
    await card(page, 1).dblclick();
    await expect(card(page, 1)).toHaveCount(0);
    expect((await card(page, 3).boundingBox())!.x).toBe(before.x);
    for (const m of [5, 10]) await expect(card(page, m)).toBeVisible();
  });

  test("a double tap on the only card does not open the add sheet", async ({ page }) => {
    await finish(page, 1);
    await card(page, 1).dblclick();
    await expect(card(page, 1)).toHaveCount(0);
    await expect(page.getByRole("dialog", { name: "Add a timer" })).toBeHidden();
  });

  test("a double tap on the add button opens the sheet without picking a length", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await startPomodoro(page);
    await page.getByRole("button", { name: "Add a timer" }).dblclick();
    await expect(page.getByRole("dialog", { name: "Add a timer" })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Timers" }).getByRole("list", { name: "Other timers" })).toHaveCount(0);
  });

  test("a double tap that drifts across Start leaves the timer running", async ({ page }) => {
    await startPomodoro(page);
    const { x, y, width, height } = (await page.getByRole("button", { name: "Start Water to a boil" }).boundingBox())!;
    for (const drift of [-20, 20]) await page.mouse.click(x + width / 2 + drift, y + height / 2);
    await expect(page.getByRole("button", { name: "Cancel Water to a boil" })).toBeVisible();
    await expect(page.getByRole("timer")).toHaveCount(1);
  });

  for (const [width, height] of [[360, 640], [375, 667], [390, 844], [412, 839]]) {
    test(`a double tap on a length adds one timer and stays on the step at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await startPomodoro(page);
      for (const length of ["15 min", "20 min"]) {
        await page.getByRole("button", { name: "Add a timer" }).click();
        await page.getByRole("dialog", { name: "Add a timer" }).getByRole("button", { name: length, exact: true }).dblclick();
        await expect(page.getByRole("timer", { name: `${length} timer time left` })).toHaveCount(1);
        await expect(page.getByText("Step 1 of 10")).toBeVisible();
      }
      await expect(page.getByRole("timer")).toHaveCount(2);
    });
  }

  test("a double tap that closes the technique note stays on the step", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await startPomodoro(page);
    await page.getByRole("button", { name: /^Boil/ }).click();
    const { x, y, width, height } = (await page.getByRole("dialog", { name: "Boil" }).getByRole("button", { name: "Got it" }).boundingBox())!;
    await page.mouse.dblclick(x + width * 0.7, y + height / 2);
    await expect(page.getByRole("dialog", { name: "Boil" })).toBeHidden();
    await expect(page.getByText("Step 1 of 10")).toBeVisible();
  });

  test("two quick taps on Next move two steps", async ({ page }) => {
    await startPomodoro(page);
    await page.getByRole("button", { name: /^Next step/ }).dblclick();
    await expect(page.getByText("Step 3 of 10")).toBeVisible();
  });

  test("the focus moves to the next card, so Enter twice dismisses both without leaving the step", async ({ page }) => {
    await finish(page, 1, 3);
    await card(page, 1).press("Enter");
    await expect(card(page, 3)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(card(page, 3)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add a timer" })).toBeFocused();
    await expect(page.getByText("Step 1 of 10")).toBeVisible();
  });

  test("while paused, the focus still lands on the add button, which does nothing", async ({ page }) => {
    await finish(page, 1);
    await page.getByRole("button", { name: "Pause" }).click();
    await card(page, 1).press("Enter");
    const add = page.getByRole("button", { name: "Add a timer" });
    await expect(add).toBeFocused();
    await page.clock.runFor(1000);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: "Add a timer" })).toBeHidden();
  });
});

test("a timer that finishes while the add sheet is open is announced there", async ({ page }) => {
  await page.clock.install();
  await startPomodoro(page);
  await addTimer(page, "1 min");
  await addTimer(page, "3 min");
  await page.clock.fastForward(61_000);
  await expect(timesUp(page)).toHaveText("Time's up: 1 min timer");
  await page.getByRole("button", { name: "Add a timer" }).click();
  const sheet = page.getByRole("dialog", { name: "Add a timer" });
  const news = sheet.getByRole("log", { name: "Finished timers" });
  await expect(news).toHaveText("");
  await page.clock.fastForward(120_000);
  await expect(news).toHaveText("Time's up: 3 min timer");
});

test("a timer that finishes on the finish screens shows there until Got it", async ({ page }) => {
  await page.clock.install();
  await startPomodoro(page);
  await addTimer(page, "1 min");
  await page.getByRole("button", { name: /^Step 10:/ }).click();
  await page.getByRole("button", { name: "Done cooking" }).click();
  await expect(page.getByRole("heading", { name: "Take a photo of your plate." })).toBeVisible();
  await page.clock.fastForward(61_000);
  const ready = page.getByRole("button", { name: /^1 min timer Time's up/ });
  await expect(ready).toBeInViewport({ ratio: 1 });
  await expect(timesUp(page)).toHaveText("Time's up: 1 min timer");
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("heading", { name: "How did it turn out?" })).toBeVisible();
  await ready.click();
  await expect(ready).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("a long step scrolls while its timer and Next stay in view", async ({ page }) => {
    const text = `${"Cut off the ends, then wash the spaghetti and drain it. ".repeat(20)}Serve.`;
    await startOwnRecipe(page, { text, timers: [["Soak", 9]] });
    const words = page.getByRole("region", { name: "Step", exact: true });
    await expect(words.getByText(text)).toBeVisible();
    await expect(page.getByRole("button", { name: /^(Next step|Skip ahead anyway)/ })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Start Soak" })).toBeInViewport({ ratio: 1 });
    expect(await words.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0);
  });

  test("three other timers fit in view, and a fourth scrolls", async ({ page }) => {
    await startPomodoro(page);
    for (const length of ["10 min", "15 min", "20 min"]) await addTimer(page, length);
    const cards = page.getByRole("list", { name: "Other timers" }).getByRole("listitem");
    await expect(cards).toHaveCount(3);
    for (const width of [390, 360]) {
      await page.setViewportSize({ width, height: 844 });
      for (const card of await cards.all()) {
        await expect(card).toBeInViewport({ ratio: 1 });
        await expect(card.getByRole("timer")).toBeInViewport({ ratio: 1 });
        expect(await card.evaluate((el) => [el, ...el.querySelectorAll("*")].every((n) => n.scrollWidth <= n.clientWidth || n.clientWidth === 0))).toBe(true);
      }
    }
    await addTimer(page, "5 min");
    expect(await page.getByRole("list", { name: "Other timers" }).evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  });

  test("a step's four timers all show, running and then finished, in the recipe's order", async ({ page }) => {
    await page.clock.install();
    const names = ["Boil the pasta", "Rest the chicken", "Toast the garlic", "Reduce the sauce"];
    await startOwnRecipe(page, { text: "Stir the spaghetti.", timers: names.map((name, n) => [name, n + 1]) });
    const rows = page.getByRole("list", { name: "This step's timers" }).getByRole("listitem");
    for (const name of [...names].reverse()) await page.getByRole("button", { name: `Start ${name}` }).click();
    for (const [n, name] of names.entries()) {
      await expect(rows.nth(n)).toContainText(name);
      await expect(rows.nth(n)).toBeInViewport({ ratio: 1 });
      await expect(rows.nth(n).getByRole("button", { name: `Cancel ${name}` })).toBeInViewport({ ratio: 1 });
    }
    const title = page.getByRole("heading", { level: 1 });
    await expect(title).toBeInViewport({ ratio: 1 });

    await page.clock.fastForward(4 * 60_000 + 1000);
    for (const [n, name] of names.entries()) {
      await expect(rows.nth(n)).toContainText(`${name}Time's up`);
      await expect(rows.nth(n).getByRole("button", { name: `Got it: ${name}` })).toBeInViewport({ ratio: 1 });
    }
    await expect(title).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: /^Next step/ })).toBeInViewport({ ratio: 1 });
  });
});

test("a member imports a pasted recipe, saves it, and deletes it", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;
  await page.goto("/signup");
  await page.getByLabel(/name/i).fill("E2E Cook");
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill("e2e-only-password-1");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/profile");
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();

  await page.goto("/recipes/new");
  await page.getByLabel("Recipe text").fill(
    [
      "E2E Garlic Noodles",
      "",
      "Ingredients",
      "200 g spaghetti",
      "3 cloves garlic, minced",
      "2 tbsp butter",
      "",
      "Instructions",
      "1. Boil the spaghetti for 9 minutes until tender, then drain.",
      "2. Saute the garlic in the butter over medium heat for 1 minute until fragrant.",
      "3. Toss the spaghetti with the garlic butter and serve.",
    ].join("\n"),
  );
  await page.getByRole("button", { name: "Turn into steps" }).click();

  const editor = page.getByRole("form", { name: "New recipe" });
  await expect(editor).toBeVisible();
  await editor.getByRole("button", { name: /Boil the spaghetti/ }).click();
  await expect(editor.getByRole("dialog", { name: "Step 1 of 3" }).locator("svg").first()).toBeVisible();
  await editor.getByRole("button", { name: "Back to the recipe" }).click();
  await editor.getByRole("button", { name: "Save recipe" }).click();

  await expect(page.getByRole("link", { name: "Start cooking" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "E2E Garlic Noodles" })).toBeVisible();
  await page.goto("/my");
  await expect(page.getByRole("link", { name: /E2E Garlic Noodles/ }).first()).toBeVisible();

  await page.getByRole("link", { name: /E2E Garlic Noodles/ }).first().click();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete recipe" }).click();
  await expect(page).toHaveURL(/\/my$/);
  await expect(page.getByRole("link", { name: /E2E Garlic Noodles/ })).toHaveCount(0);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("cooking mode renders every station without errors or running animations", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/stage-lab");
    await expect(page.locator("svg").first()).toBeVisible();
    // The stage reads the motion preference after hydration, so loops may start and then stop.
    await expect
      .poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length))
      .toBe(0);
    expect(errors).toEqual([]);
  });
});

test("a recipe can be read through, and its servings carry into the cook", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/");
  await page.getByRole("link", { name: /Garlic & Basil Pomodoro/ }).first().click();
  const start = page.getByRole("link", { name: "Start cooking" });
  await expect(start).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);

  const steps = page.getByRole("region", { name: "Steps" }).getByRole("listitem");
  await expect(steps).toHaveCount(10);
  const text = steps.first().locator("p");
  await expect(text).toBeHidden();
  await steps.first().locator("summary").click();
  await expect(text).toBeVisible();

  await page.getByRole("link", { name: "More servings" }).click();
  await expect(start).toHaveAttribute("href", /\?serves=\d+$/);

  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(start).toBeInViewport({ ratio: 1 });
  const last = (await steps.last().boundingBox())!;
  expect(last.y + last.height).toBeLessThan((await start.boundingBox())!.y);
});

test("old Cook links lead to search, and tapping a technique explains it", async ({ page }) => {
  await page.goto("/cook?q=beef");
  await expect(page).toHaveURL(/\/recipes\?q=beef$/);
  await expect(page.getByRole("searchbox")).toHaveValue("beef");
  await page.goto("/cook");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "What are you cooking?" })).toBeVisible();
  await page.goto("/recipes");
  await page.getByRole("searchbox").fill("pomodoro");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/recipes\?q=pomodoro$/);
  await page.getByRole("link", { name: /Garlic & Basil Pomodoro/ }).first().click();
  await page.getByRole("link", { name: "Start cooking" }).click();
  await page.getByRole("button", { name: /^Start cooking/ }).click();

  await page.getByRole("button", { name: /^Boil/ }).click();
  const sheet = page.getByRole("dialog", { name: "Boil" });
  await expect(sheet).toContainText("bubbling hard");
  await sheet.getByRole("button", { name: "Got it" }).click();
  await expect(sheet).toBeHidden();
});

test("the bottom bar reaches Home, Add and Profile, where a guest can log in", async ({ page }) => {
  const tab = (name: string) => page.getByRole("navigation", { name: "Main" }).getByRole("link", { name });
  await page.goto("/");
  await expect(tab("Home")).toHaveAttribute("aria-current", "page");
  await tab("Profile").click();
  await expect(tab("Profile")).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
  await tab("Add").click();
  await expect(page).toHaveURL(/\/recipes\/new$/);

  await page.goto("/");
  await page.getByRole("link", { name: "Use a link" }).click();
  await expect(page.getByLabel("Recipe link")).toBeVisible();
});

test("a cook in progress can be picked up from Home", async ({ page }) => {
  await startPomodoro(page);
  await page.getByRole("button", { name: /^Next step/ }).click();
  await expect(page.getByText("Step 2 of 10")).toBeVisible();
  const card = page.getByRole("region", { name: "Pick up where you left off" }).getByRole("link", { name: /Garlic & Basil Pomodoro/ });
  // Home reads the cook from the server, which hears of each step a moment later.
  await expect.poll(() => page.evaluate(() => localStorage.getItem("cookbook:outbox"))).toBe("[]");
  await page.goto("/");
  await expect(card).toContainText("Step 2 of 10");
  await card.click();
  await expect(page.getByText("Step 2 of 10")).toBeVisible();
  await page.getByRole("link", { name: "Close, back to the recipe" }).click();
  await page.getByRole("link", { name: "Resume cooking" }).click();
  await expect(page.getByText("Step 2 of 10")).toBeVisible();
});

test("Back on a recipe returns to the page before it, or Home when that was not in the app", async ({ page }) => {
  await page.goto("/recipes?q=basil");
  await page.getByRole("link", { name: /Garlic & Basil Pomodoro/ }).first().click();
  await expect(page.getByRole("link", { name: "Start cooking" })).toBeVisible();
  await page.getByRole("link", { name: "More servings" }).click();
  await expect(page).toHaveURL(/serves=/);
  const recipe = page.url();
  await page.getByRole("link", { name: "Back", exact: true }).click();
  await expect(page).toHaveURL(/\/recipes\?q=basil$/);

  const direct = await page.context().newPage();
  await direct.goto("data:text/html,elsewhere");
  await direct.goto(recipe);
  await direct.getByRole("link", { name: "Back", exact: true }).click();
  await expect(direct.getByRole("heading", { level: 1, name: "What are you cooking?" })).toBeVisible();
});

test("Back on a recipe skips the cook and the editor that were opened from it", async ({ page }) => {
  const back = page.getByRole("link", { name: "Back", exact: true });
  await startPomodoro(page);
  await page.getByRole("link", { name: "Close, back to the recipe" }).click();
  await back.click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "What are you cooking?" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Pick up where you left off" })).toBeVisible();

  await startOwnRecipe(page, { text: "Stir the spaghetti.", timers: [] });
  await page.goto("/recipes?q=E2E+Timers");
  await page.getByRole("link", { name: /E2E Timers/ }).first().click();
  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await page.getByRole("link", { name: "Back to recipe" }).click();
  await back.click();
  await expect(page).toHaveURL(/\/recipes\?q=E2E\+Timers$/);
  await expect(page.getByRole("searchbox")).toHaveValue("E2E Timers");
});

test("leaving a new recipe without saving discards it, and the next one is guarded too", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const add = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Add", exact: true });
  const editor = page.getByRole("form", { name: "New recipe" });
  const warning = page.getByRole("dialog", { name: "Leave without saving?" });
  const startFromScratch = async (title: string) => {
    await page.getByRole("button", { name: "Start from scratch" }).click();
    await editor.getByLabel("Title", { exact: true }).fill(title);
  };

  await page.goto("/");
  await page.getByRole("link", { name: "Use a link" }).click();
  await startFromScratch("Draft to discard");
  await add.click();
  await warning.getByRole("button", { name: "Leave without saving" }).click();
  await expect(page).toHaveURL(/\/recipes\/new$/);
  await expect(editor).toHaveCount(0);

  await startFromScratch("Draft to keep");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Profile" }).click();
  await warning.getByRole("button", { name: "Keep editing" }).click();
  await expect(page).toHaveURL(/\/recipes\/new$/);
  await expect(editor.getByLabel("Title", { exact: true })).toHaveValue("Draft to keep");
});

test("the navigation marks the tab a page belongs to, and the rail the page itself", async ({ page }) => {
  const current = page.getByRole("navigation", { name: "Main" }).locator("[aria-current=page]");
  for (const [path, tab] of [["/recipes", "Home"], ["/my", "Profile"], ["/history", "Profile"], ["/skills", "Profile"]]) {
    await page.goto(path);
    await expect(current).toHaveText([tab]);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const [path, name] of [["/my", "My recipes"], ["/history", "History"], ["/skills", "Skills"], ["/profile", "Profile"], ["/recipes", "Home"]]) {
    await page.goto(path);
    await expect(current).toHaveText([name]);
  }
  await page.getByRole("link", { name: /Garlic & Basil Pomodoro/ }).first().click();
  await expect(page.getByRole("link", { name: "Start cooking" })).toBeVisible();
  await expect(current).toHaveText(["Home"]);
});

for (const width of [390, 1280]) {
  test(`Home's loading blocks sit where its content lands at ${width} wide`, async ({ page }) => {
    await writeOwnRecipe(page, { text: "Stir the spaghetti.", timers: [] });
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/profile");
    let load = () => {};
    const held = new Promise<void>((resolve) => (load = resolve));
    await page.route(/\/\?_rsc=/, async (route) => {
      if (!route.request().headers()["next-router-prefetch"]) await held;
      await route.continue();
    });
    // The loading page comes with the prefetch of Home.
    await page.waitForLoadState("networkidle");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Home", exact: true }).click();
    const box = async (selector: string) => {
      const { x, y, width: w, height } = (await page.locator(selector).first().boundingBox())!;
      return { x, y, w, height };
    };
    const blocks = "main [aria-busy] > ";
    await expect(page.locator("main [aria-busy]")).toBeVisible();
    const before = [await box(`${blocks} div >> nth=1`), await box(`${blocks} .grid >> .tile`)];
    const title = await box(`${blocks} div >> nth=0`);
    load();
    const heading = page.getByRole("heading", { level: 1, name: "What are you cooking?" });
    await expect(heading).toBeVisible();
    const after = [await box("main input[type=search]"), await box("main section[aria-labelledby=recipes] li .tile")];
    for (const [i, place] of after.entries()) for (const side of ["x", "y", "w", "height"] as const) expect(Math.abs(place[side] - before[i][side]), `${i} ${side}`).toBeLessThanOrEqual(1);
    expect((await box("main h1")).height).toBe(title.height);
  });
}

test("dish pictures are drawn as they come into view, without moving the page", async ({ page }) => {
  await page.goto("/");
  const pictures = page.getByRole("region", { name: "Or cook an example" }).getByRole("listitem");
  await expect(pictures.first().locator("svg").first()).toBeVisible();
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await expect(pictures.last().locator("svg")).toHaveCount(0);
  await pictures.last().scrollIntoViewIfNeeded();
  await expect(pictures.last().locator("svg").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
});

const finishQuestion = (page: Page) => page.getByRole("dialog", { name: /20 min timer still has \d+:\d\d left\./ });
const leaveQuestion = (page: Page) => page.getByRole("dialog", { name: "Timers only ring while this screen is open." });
const close = (page: Page) => page.getByRole("link", { name: "Close, back to the recipe" });

test("after a reload, any tap brings the chime and the vibration back", async ({ page }) => {
  await page.addInitScript(() => {
    const heard = { sounds: 0, buzzes: 0 };
    Object.assign(window, { heard });
    const play = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      heard.sounds++;
      play.call(this, when);
    };
    navigator.vibrate = () => Boolean(++heard.buzzes);
  });
  await page.clock.install();
  await startPomodoro(page);
  await addTimer(page, "1 min");
  await page.reload();
  await page.getByRole("heading", { level: 1 }).click();
  await page.clock.fastForward(61_000);
  await expect(page.getByRole("button", { name: /^1 min timer Time's up/ })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { heard: object }).heard)).toEqual({ sounds: 3, buzzes: 1 });
});

test.describe("finishing with a timer running", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
    await startPomodoro(page);
    await addTimer(page, "20 min");
    await page.getByRole("button", { name: /^Step 10:/ }).click();
    await page.getByRole("button", { name: "Done cooking" }).click();
    await expect(page.getByRole("heading", { name: "Take a photo of your plate." })).toBeVisible();
    await expect(page.getByRole("timer", { name: "20 min timer time left" })).toBeInViewport({ ratio: 1 });
    await page.getByLabel("Photo of your dish").setInputFiles({ name: "plate.png", mimeType: "image/png", buffer: PLATE });
    await page.getByRole("button", { name: "Use this photo" }).click();
    await expect(page.getByRole("timer", { name: "20 min timer time left" })).toBeInViewport({ ratio: 1 });
    await page.getByRole("radio", { name: /Really good/ }).click();
    await page.getByLabel("One note for next time").fill("More basil.");
  });

  test("Keep cooking goes back to the step, with the timer, photo, rating and note intact", async ({ page }) => {
    await page.getByRole("button", { name: "Save this cook" }).click();
    await expect(finishQuestion(page)).toBeVisible();
    const keep = page.getByRole("button", { name: "Keep cooking" });
    await expect(keep).toBeFocused();
    await page.clock.runFor(1000);
    await keep.click();
    await expect(finishQuestion(page)).toBeHidden();
    await expect(page.getByText("Step 10 of 10")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await expect(page.getByRole("timer", { name: "20 min timer time left" })).toBeVisible();

    await page.clock.runFor(1000);
    await page.getByRole("button", { name: "Done cooking" }).click();
    await expect(page.getByRole("img", { name: "Your Garlic & Basil Pomodoro" })).toBeVisible();
    await page.getByRole("button", { name: "Use this photo" }).click();
    await expect(page.getByRole("radio", { name: /Really good/ })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByLabel("One note for next time")).toHaveValue("More basil.");
  });

  for (const button of ["Save this cook", "Skip"]) {
    test(`${button} asks, and Finish anyway saves`, async ({ page }) => {
      await page.getByRole("button", { name: button }).click();
      await expect(finishQuestion(page)).toBeVisible();
      await page.clock.runFor(1000);
      await page.getByRole("button", { name: "Finish anyway" }).click();
      await expect(page.getByText("Session logged")).toBeVisible();
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(page.getByRole("timer")).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1, name: "Garlic & Basil Pomodoro" })).toBeFocused();
      await expect.poll(() => page.evaluate(() => localStorage.getItem("cookbook:outbox"))).toBe("[]");
      await page.goto("/history");
      await expect(page.getByText("More basil.")).toHaveCount(button === "Skip" ? 0 : 1);
    });
  }

  test("a timer that ends while the question is open rings there, and the question stops saying it runs", async ({ page }) => {
    await page.getByRole("button", { name: "Save this cook" }).click();
    await expect(finishQuestion(page)).toBeVisible();
    await page.clock.fastForward(20 * 60_000);
    const question = page.getByRole("dialog", { name: "Time's up: 20 min timer." });
    await expect(question).toBeVisible();
    await expect(question.getByRole("log", { name: "Finished timers" })).toHaveText("Time's up: 20 min timer");
    await expect(question).not.toContainText("left");
    await question.getByRole("button", { name: "Keep cooking" }).click();
    await expect(page.getByRole("button", { name: /^20 min timer Time's up/ })).toBeVisible();
  });

  test("a double tap on Save only opens the question", async ({ page }) => {
    await page.getByRole("button", { name: "Save this cook" }).press("Enter");
    await page.keyboard.press("Enter");
    await expect(finishQuestion(page)).toBeVisible();
    await expect(page.getByRole("heading", { name: "How did it turn out?" })).toBeVisible();
  });
});

test.describe("closing with a timer running", () => {
  test("a guest is asked, and can keep cooking or leave", async ({ page }) => {
    await page.clock.install();
    await startPomodoro(page);
    await addTimer(page, "20 min");
    await close(page).click();
    await expect(leaveQuestion(page)).toContainText(/20 min timer, \d+:\d\d left/);
    await expect(page.getByRole("button", { name: "Keep cooking" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(leaveQuestion(page)).toBeHidden();
    await expect(close(page)).toBeFocused();
    await expect(page.getByText("Step 1 of 10")).toBeVisible();

    await page.clock.runFor(1000);
    await close(page).click();
    await page.clock.fastForward(20 * 60_000);
    await expect(leaveQuestion(page)).toContainText("20 min timer, time's up");
    await expect(leaveQuestion(page).getByRole("log", { name: "Finished timers" })).toHaveText("Time's up: 20 min timer");
    await page.getByRole("button", { name: "Leave anyway" }).click();
    await expect(page).toHaveURL(/\/recipes\/[^/?]+$/);
  });

  test("a member is asked about a recipe's own timer, but not while paused or once it has rung", async ({ page }) => {
    await page.clock.install();
    await startOwnRecipe(page, { text: "Stir the spaghetti.", timers: [["Soak", 9]] });
    await page.getByRole("button", { name: "Start Soak" }).click();
    await close(page).click();
    await expect(leaveQuestion(page)).toBeVisible();
    await page.clock.runFor(1000);
    await page.getByRole("button", { name: "Leave anyway" }).click();
    await page.getByRole("link", { name: "Resume cooking" }).click();
    await page.getByRole("button", { name: "Pause" }).click();
    await close(page).click();
    await page.getByRole("link", { name: "Resume cooking" }).click();
    await page.getByRole("button", { name: "Resume" }).click();
    await page.clock.fastForward(9 * 60_000);
    await expect(page.getByRole("button", { name: "Got it: Soak" })).toBeVisible();
    await close(page).click();
    await expect(page.getByRole("link", { name: "Resume cooking" })).toBeVisible();
  });

  test("a double tap on Keep cooking does not reach the step underneath", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 560 });
    await startPomodoro(page);
    await addTimer(page, "20 min");
    await close(page).click();
    await expect(leaveQuestion(page)).toBeVisible();
    await page.waitForTimeout(700);
    const { x, y, width, height } = (await page.getByRole("button", { name: "Keep cooking" }).boundingBox())!;
    await page.evaluate(() => {
      Object.assign(window, { reached: 0 });
      document.querySelector("section")!.parentElement!.addEventListener("click", () => ((window as unknown as { reached: number }).reached += 1));
    });
    await page.mouse.dblclick(x + width / 2, y + height / 2);
    await expect(leaveQuestion(page)).toBeHidden();
    await expect(page.getByText("Step 1 of 10")).toBeVisible();
    await expect(page.getByRole("timer")).toHaveCount(1);
    expect(await page.evaluate(() => (window as unknown as { reached: number }).reached)).toBe(0);
  });
});

test("the chosen servings come back when a cook is resumed from Home or History", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Garlic & Basil Pomodoro/ }).first().click();
  const base = await page.getByText(/^\d+ servings$/).innerText();
  await page.getByRole("link", { name: "More servings" }).click();
  await expect(page.getByText(base, { exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "More servings" }).click();
  await expect(page).toHaveURL(new RegExp(`serves=${parseInt(base) + 2}$`));
  await page.getByRole("link", { name: "Start cooking" }).click();
  const spaghetti = page.getByRole("button", { name: /spaghetti/i });
  await expect(spaghetti).toBeVisible();
  const scaled = (await spaghetti.textContent())!;
  await expect.poll(() => page.evaluate(() => localStorage.getItem("cookbook:outbox"))).toBe("[]");

  await page.goto("/");
  await page.getByRole("region", { name: "Pick up where you left off" }).getByRole("link").click();
  await expect(spaghetti).toHaveText(scaled);

  await page.goto("/history");
  await page.getByRole("link", { name: "Back to cooking" }).click();
  await expect(spaghetti).toHaveText(scaled);

  await close(page).click();
  await expect(page).toHaveURL(new RegExp(`serves=${parseInt(base) + 2}$`));
});

test("a cook left unfinished 14 days ago does not come back", async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now - 14 * 86_400_000 });
  await startPomodoro(page);
  await addTimer(page, "20 min");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("cookbook:outbox"))).toBe("[]");
  const url = page.url();
  await page.clock.setSystemTime(now);
  await page.goto(url);
  const fresh = page.getByRole("heading", { name: "Get everything out first." });
  await expect(fresh).toBeVisible();
  await expect(timesUp(page)).toHaveCount(0);

  // One saved before the server existed is uploaded first, so History still has it.
  await page.evaluate((old) => {
    const key = Object.keys(localStorage).find((k) => k.startsWith("cookbook:session:"))!;
    const at = (n: number) => ({ id: crypto.randomUUID(), at: old + n });
    localStorage.setItem(key, JSON.stringify([{ type: "session_started", ...at(0) }, { type: "cooking_started", ...at(1) }]));
  }, now - 14 * 86_400_000);
  await page.goto(url);
  await expect(fresh).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("cookbook:outbox"))).toBe("[]");
  await page.goto("/history");
  await expect(page.getByRole("link", { name: "See what you did" })).toHaveCount(2);
});

test("a cook waiting on an overnight timer is still there after 13 hours", async ({ page }) => {
  await page.clock.install();
  await startOwnRecipe(page, { text: "Soak the spaghetti.", timers: [["Soak", 1440]] });
  await page.getByRole("button", { name: "Start Soak" }).click();
  await page.clock.fastForward(13 * 3_600_000);
  await page.reload();
  await expect(page.getByRole("timer", { name: "Soak time left" })).toHaveText(/^10:5\d:\d\d$/);
});

test("the editor refuses a timer over 24 hours", async ({ page }) => {
  await page.goto("/recipes/new");
  await page.getByRole("button", { name: "Start from scratch" }).click();
  const editor = page.getByRole("form", { name: "New recipe" });
  await editor.getByLabel("Title", { exact: true }).fill("Cured egg yolks");
  await editor.getByRole("button", { name: "Add a step" }).click();
  await expect(editor.getByLabel("What to do")).toBeFocused();
  await editor.getByLabel("What to do").fill("Cure the yolks.");
  await editor.getByRole("button", { name: "Add a timer to step 1" }).click();
  await editor.getByLabel("Minutes, timer 1").fill("1441");
  await editor.getByRole("button", { name: "Done", exact: true }).click();
  await editor.getByRole("button", { name: "Save recipe" }).click();
  await expect(editor.getByText("Step 1: a timer can run for 24 hours at most").first()).toBeVisible();
  await expect(editor.getByLabel("Minutes, timer 1")).toBeFocused();
});

test.describe("large text on a small phone", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  /** What of the text is cut off by the screen or a box around it, or lies under something else. */
  const hidden = (time: Locator) =>
    time.evaluate((el) => {
      el.scrollIntoView({ block: "center" });
      const seen: DOMRect[] = [];
      const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (words.nextNode()) {
        if (words.currentNode.parentElement!.closest(".sr-only")) continue;
        const range = document.createRange();
        range.selectNode(words.currentNode);
        seen.push(range.getBoundingClientRect());
      }
      const text = { left: Math.min(...seen.map((r) => r.left)), right: Math.max(...seen.map((r) => r.right)), top: seen[0].top, bottom: seen[0].bottom };
      const problems: string[] = [];
      const inside = (box: { left: number; right: number }, name: string) => {
        if (text.left < box.left - 0.5 || text.right > box.right + 0.5) problems.push(`cut off by ${name}`);
      };
      inside({ left: 0, right: innerWidth }, "the screen");
      for (let box = el.parentElement; box; box = box.parentElement) {
        if (getComputedStyle(box).overflowX !== "visible") inside(box.getBoundingClientRect(), box.className);
      }
      for (let x = text.left + 1; x < text.right; x += 4) {
        const top = document.elementFromPoint(x, (text.top + text.bottom) / 2);
        // Only the cross of a Cancel button is drawn; the clear space that makes it easy to hit may reach over the time.
        const cross = top?.closest("button")?.querySelector("svg")?.getBoundingClientRect();
        if (cross && (x < cross.left || x > cross.right)) continue;
        if (top !== el && !el.contains(top)) problems.push(`under ${top?.getAttribute("aria-label") ?? top?.textContent} at ${Math.round(x)}`);
      }
      return problems;
    });

  for (const size of [100, 150, 200]) {
    test(`every running time can be read in full at ${size}%`, async ({ page }) => {
      await startOwnRecipe(page, { text: "Stir the spaghetti.", timers: [["Soak the spaghetti overnight", 1439], ["Rest", 20]] });
      await page.addStyleTag({ content: `html { font-size: ${size}% }` });
      const check = async (count: number) => {
        await expect(page.getByRole("timer")).toHaveCount(count);
        for (const time of await page.getByRole("timer").all()) expect(await hidden(time), await time.innerText()).toEqual([]);
      };
      await page.getByRole("button", { name: "Start Rest" }).click();
      await check(1);
      await page.getByRole("button", { name: "Start Soak the spaghetti overnight" }).click();
      await check(2);
      await page.getByRole("button", { name: /^(Next step|Skip ahead anyway)/ }).click();
      await expect(page.getByText("Step 2 of 2")).toBeVisible();
      await expect(page.getByRole("timer")).toHaveCount(2);
      for (const time of await page.getByRole("timer").all()) {
        await time.evaluate((el) => el.closest("li")!.scrollIntoView({ inline: "end" }));
        expect(await hidden(time), await time.innerText()).toEqual([]);
      }
    });

    test(`the header clock stays clear of the buttons at ${size}%`, async ({ page }) => {
      await page.clock.install();
      await startPomodoro(page);
      await page.addStyleTag({ content: `html { font-size: ${size}% }` });
      const clock = page.getByRole("banner").getByText("Cooking for").locator("..");
      await expect(clock).toContainText("0:0");
      expect(await hidden(clock)).toEqual([]);
      await page.clock.fastForward(3_725_000);
      await expect(clock).toContainText("1:02:");
      expect(await hidden(clock)).toEqual([]);
    });
  }
});

test.describe("cancelling from a small timer card", () => {
  const question = (page: Page, name: string) => page.getByRole("dialog", { name: `Cancel ${name}?` });

  test("asks first on another step, for a recipe's timer and an added one", async ({ page }) => {
    await page.clock.install();
    await startPomodoro(page);
    await page.getByRole("button", { name: "Start Water to a boil" }).click();
    await page.getByRole("button", { name: /^Next step/ }).click();
    await addTimer(page, "20 min");
    const others = page.getByRole("list", { name: "Other timers" });
    for (const [name, left] of [["Water to a boil", 1], ["20 min timer", 0]] as const) {
      const cancel = others.getByRole("button", { name: `Cancel ${name}` });
      await page.clock.runFor(1000);
      await cancel.click();
      await expect(question(page, name)).toContainText(/\d+:\d\d left\./);
      await expect(page.getByRole("button", { name: "Keep timer" })).toBeFocused();
      await page.clock.runFor(1000);
      await page.keyboard.press("Enter");
      await expect(question(page, name)).toBeHidden();
      await expect(cancel).toBeFocused();
      await expect(others.getByRole("timer")).toHaveCount(left + 1);

      await page.clock.runFor(1000);
      await cancel.dblclick();
      await expect(question(page, name)).toBeVisible();
      await page.clock.runFor(1000);
      await page.getByRole("button", { name: "Cancel timer" }).click();
      await expect(page.getByRole("timer")).toHaveCount(left);
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(page.getByRole("button", { name: "Add a timer" })).toBeFocused();
    }
    await expect(page.getByText("Step 2 of 10")).toBeVisible();
  });

  test("a timer's own step cancels it at once", async ({ page }) => {
    await startPomodoro(page);
    await page.getByRole("button", { name: "Start Water to a boil" }).click();
    await page.waitForTimeout(700);
    await page.getByRole("button", { name: "Cancel Water to a boil" }).click();
    await expect(page.getByRole("button", { name: "Start Water to a boil" })).toBeVisible();
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  for (const place of ["the steps", "the finish screens"]) {
    test(`asks on ${place}, and a timer that ends meanwhile closes the question and rings`, async ({ page }) => {
      await page.clock.install();
      await startPomodoro(page);
      await addTimer(page, "1 min");
      await addTimer(page, "20 min");
      if (place !== "the steps") {
        await page.getByRole("button", { name: /^Step 10:/ }).click();
        await page.getByRole("button", { name: "Done cooking" }).click();
      }
      await page.getByRole("button", { name: "Cancel 1 min timer" }).click();
      await expect(question(page, "1 min timer")).toBeVisible();
      await page.clock.fastForward(61_000);
      await expect(page.getByRole("dialog")).toBeHidden();
      const ready = page.getByRole("button", { name: /^1 min timer Time's up/ });
      await expect(ready).toBeVisible();
      await expect(ready).toBeFocused();
      await expect(timesUp(page)).toHaveText("Time's up: 1 min timer");
      // A press meant for the question a moment ago does not dismiss it.
      await page.keyboard.press("Enter");
      await expect(ready).toBeVisible();

      await page.clock.runFor(1000);
      await page.getByRole("button", { name: "Cancel 20 min timer" }).click();
      await page.clock.runFor(1000);
      await page.getByRole("button", { name: "Cancel timer" }).click();
      await expect(page.getByRole("timer")).toHaveCount(0);
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(ready).toBeFocused();
    });
  }
});

test.describe("the browser's Back button", () => {
  const warning = (page: Page) => page.getByRole("dialog", { name: "Leave without saving?" });
  const title = (page: Page) => page.getByRole("form", { name: "New recipe" }).getByLabel("Title", { exact: true });
  const writeDraft = async (page: Page) => {
    await page.goto("/profile");
    await page.goto("/");
    await page.getByRole("link", { name: "Use a link" }).click();
    await page.getByRole("button", { name: "Start from scratch" }).click();
    await title(page).fill("Swiped away");
  };
  const back = (page: Page) => page.evaluate(() => history.back());

  test("asks before it drops an unsaved recipe, every time", async ({ page }) => {
    await writeDraft(page);
    for (let n = 0; n < 2; n++) {
      await back(page);
      await warning(page).getByRole("button", { name: "Keep editing" }).click();
      await expect(warning(page)).toBeHidden();
      await expect(title(page)).toHaveValue("Swiped away");
    }
    await back(page);
    await warning(page).getByRole("button", { name: "Leave without saving" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "What are you cooking?" })).toBeVisible();
  });

  test("takes one press once there is nothing left to lose", async ({ page }) => {
    await writeDraft(page);
    await page.getByRole("button", { name: "Start over" }).click();
    await warning(page).getByRole("button", { name: "Leave without saving" }).click();
    await expect(page.getByRole("button", { name: "Start from scratch" })).toBeVisible();
    await back(page);
    await expect(page).toHaveURL(/\/$/);
  });

  test("goes Home when the editor was the first page", async ({ context }) => {
    const page = await context.newPage();
    await page.goto("/");
    const [tab] = await Promise.all([context.waitForEvent("page"), page.evaluate(() => void window.open("/recipes/new"))]);
    await tab.getByRole("button", { name: "Start from scratch" }).click();
    await title(tab).fill("Opened directly");
    await back(tab);
    await warning(tab).getByRole("button", { name: "Leave without saving" }).click();
    await expect(tab).toHaveURL(/\/$/);
  });

  test("asks before it closes a cook with a timer running, also after a reload", async ({ page }) => {
    await startPomodoro(page);
    await addTimer(page, "20 min");
    await back(page);
    await expect(leaveQuestion(page)).toContainText("20 min timer");
    await page.waitForTimeout(700);
    await page.getByRole("button", { name: "Keep cooking" }).click();
    await expect(page.getByRole("timer")).toHaveCount(1);
    await page.reload();
    await expect(page.getByText("Step 1 of 10")).toBeVisible();
    await back(page);
    await expect(leaveQuestion(page)).toBeVisible();
    await page.waitForTimeout(700);
    await page.getByRole("button", { name: "Leave anyway" }).click();
    await expect(page.getByRole("link", { name: "Resume cooking" })).toBeVisible();
  });

  test("leaves a cook at once when no timer is running, even if one was", async ({ page }) => {
    await startPomodoro(page);
    await addTimer(page, "20 min");
    await page.getByRole("button", { name: "Pause" }).click();
    await back(page);
    await expect(page.getByRole("link", { name: /^(Start|Resume) cooking/ })).toBeVisible();
  });
});

test("Home asks a new cook for a first recipe, then puts their own first", async ({ page }) => {
  await page.goto("/");
  const first = page.getByRole("region", { name: "Add your first recipe" });
  await expect(first.getByRole("link", { name: "Paste a recipe" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Or cook an example" }).getByRole("listitem").first()).toBeVisible();
  await expect(page.getByRole("searchbox")).toHaveCount(0);

  await startOwnRecipe(page, { text: "Stir the spaghetti.", timers: [] });
  await page.goto("/");
  await expect(first).toHaveCount(0);
  const own = page.getByRole("region", { name: "Your recipes · 1" });
  await expect(own.getByRole("link", { name: /E2E Timers/ })).toBeVisible();
  await expect(own.getByRole("link", { name: "Add a recipe" })).toBeVisible();
  await page.getByRole("link", { name: /Example recipes/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Example recipes" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Garlic & Basil Pomodoro/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /E2E Timers/ })).toHaveCount(0);
});

test.describe("writing a recipe", () => {
  const editor = (page: Page) => page.getByRole("form", { name: "New recipe" });
  const paste = async (page: Page) => {
    await page.goto("/recipes/new");
    await page.getByLabel("Recipe text").fill("Garlic Toast\n\nIngredients\n2 slices bread\n1 clove garlic\n\nInstructions\n1. Toast the bread.\n2. Rub the garlic on the bread.\n3. Serve the toast.");
    await page.getByRole("button", { name: "Turn into steps" }).click();
    await expect(editor(page).getByRole("heading", { level: 1, name: "Garlic Toast" })).toBeVisible();
  };

  test("an unfinished recipe is still there after the tab is closed, until it is thrown away", async ({ page, context }) => {
    await paste(page);
    await editor(page).getByRole("button", { name: /Rub the garlic/ }).click();
    await editor(page).getByLabel("What to do").fill("Rub a lot of garlic on the bread.");
    await page.close();

    const next = await context.newPage();
    await next.goto("/recipes/new");
    const offer = next.getByRole("region", { name: "Finish the recipe you started?" });
    await expect(offer).toContainText("Garlic Toast");
    await offer.getByRole("button", { name: "Continue" }).click();
    await expect(editor(next).getByRole("button", { name: /Rub a lot of garlic/ })).toBeVisible();

    await next.getByRole("button", { name: "Start over" }).click();
    await next.getByRole("button", { name: "Leave without saving" }).click();
    await expect(next.getByLabel("Recipe text")).toBeVisible();
    await expect(offer).toHaveCount(0);
  });

  test("a save that never reaches the server keeps the recipe, here and on the device", async ({ page }) => {
    await paste(page);
    await page.route("**/recipes/new", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
    await editor(page).getByRole("button", { name: "Save recipe" }).click();
    await expect(editor(page).getByRole("alert")).toContainText("could not be saved");
    await expect(editor(page).getByRole("button", { name: /Rub the garlic/ })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("cookbook:draft"))).toContain("Garlic Toast");
  });

  test("Back closes an open step and stays on the recipe", async ({ page }) => {
    await page.goto("/");
    await paste(page);
    await editor(page).getByRole("button", { name: /Toast the bread/ }).click();
    const step = editor(page).getByRole("dialog");
    await expect(step).toBeVisible();
    await page.evaluate(() => history.back());
    await expect(step).toHaveCount(0);
    await expect(page).toHaveURL(/\/recipes\/new$/);
    await expect(page.getByRole("dialog", { name: "Leave without saving?" })).toBeHidden();
  });

  test("steps are walked through, moved and removed, and an empty one is dropped", async ({ page }) => {
    await paste(page);
    const form = editor(page);
    const steps = form.getByRole("region", { name: "Steps" }).getByRole("listitem");
    await form.getByRole("button", { name: /Toast the bread/ }).click();
    await form.getByRole("button", { name: "Next step" }).click();
    await expect(form.getByRole("dialog", { name: "Step 2 of 3" })).toBeVisible();
    await form.getByRole("button", { name: "Next step" }).click();
    await form.getByRole("button", { name: "Remove step 3" }).click();
    await expect(steps).toHaveCount(2);

    await form.getByRole("button", { name: "Add a step" }).click();
    await form.getByRole("button", { name: "Done", exact: true }).click();
    await expect(steps).toHaveCount(2);
    await expect(form.getByRole("button", { name: "Add a step" })).toBeFocused();

    await form.getByRole("button", { name: "Reorder", exact: true }).click();
    await form.getByRole("button", { name: "Move step 2 up" }).click();
    await expect(steps.first()).toContainText("Rub the garlic");
  });

  test("a long recipe fits a small phone without scrolling sideways", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/recipes/new");
    await page.getByLabel("Recipe text").fill("Toast\n\nIngredients\n2 tbsp extra virgin olive oil\n4 cloves garlic\n1 tbsp smoked paprika\n1 tsp dried oregano\n\nInstructions\n1. Mix the olive oil, garlic, smoked paprika and dried oregano in a bowl for 5 minutes.");
    await page.getByRole("button", { name: "Turn into steps" }).click();
    await expect(editor(page).getByRole("button", { name: "garlic 4 cloves" })).toBeVisible();
    const spare = () => page.evaluate(() => document.documentElement.clientWidth - document.documentElement.scrollWidth);
    expect(await spare()).toBe(0);
    await editor(page).getByRole("button", { name: /Mix the olive oil/ }).click();
    expect(await editor(page).getByRole("dialog").evaluate((d) => [...d.querySelectorAll("*")].some((el) => !el.closest("svg") && el.getBoundingClientRect().right > innerWidth))).toBe(false);
  });

  test("a problem in an ingredient opens it", async ({ page }) => {
    await paste(page);
    const form = editor(page);
    await form.getByRole("button", { name: /^bread/ }).click();
    await form.getByLabel("Quantity").fill("two");
    await form.getByRole("button", { name: "Done", exact: true }).click();
    await form.getByRole("button", { name: "Save recipe" }).click();
    await expect(form.getByLabel("Quantity")).toBeFocused();
    await expect(form.getByLabel("Quantity")).toHaveAttribute("aria-invalid", "true");
  });
});

test("a cook's own photo becomes the recipe's picture, the newest unless they choose another", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // A finished cook reopens on its recap for 15 minutes, and the server takes no cooks from the future.
  await page.clock.install({ time: Date.now() - 20 * 60_000 });
  const cook = async () => {
    await page.getByRole("button", { name: /^Next step/ }).click();
    await page.getByRole("button", { name: "Done cooking" }).click();
    await page.getByLabel("Photo of your dish").setInputFiles({ name: "plate.png", mimeType: "image/png", buffer: PLATE });
    await page.getByRole("button", { name: "Use this photo" }).click();
    await page.getByRole("radio", { name: /Really good/ }).click();
    await page.getByRole("button", { name: "Save this cook" }).click();
    await expect(page.getByText("Photo saved")).toBeVisible();
    const done = page.getByRole("link", { name: "Done", exact: true });
    const next = page.getByRole("button", { name: "Next", exact: true });
    while (await done.or(next).first().waitFor().then(() => next.isVisible())) await next.click();
    await done.click();
  };
  const card = page.getByRole("region", { name: "Your recipes · 1" }).getByRole("listitem").first();
  const picture = page.getByRole("img", { name: "Your E2E Timers" });
  const src = async () => (await picture.getAttribute("src"))!;
  const change = page.getByRole("button", { name: "Change photo" });

  await startOwnRecipe(page, { text: "Stir the spaghetti.", timers: [] });
  await cook();
  await expect(card.locator("img")).toBeVisible();
  await card.getByRole("link").click();
  await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(2);
  await expect(change).toHaveCount(0);
  const first = await src();

  await page.clock.fastForward(20 * 60_000);
  await page.getByRole("link", { name: "Cook it again" }).click();
  await page.getByRole("button", { name: /^Start cooking/ }).click();
  await cook();
  await card.getByRole("link").click();
  await expect(change).toBeVisible();
  const second = await src();
  expect(second).not.toBe(first);

  const sheet = page.getByRole("dialog", { name: "Choose a photo" });
  await change.click();
  await expect(sheet.getByRole("button", { pressed: true })).toContainText("Newest");
  await sheet.getByRole("button", { pressed: false }).filter({ has: page.locator("img") }).click();
  await expect(sheet).toBeHidden();
  await expect(picture).toHaveAttribute("src", first);
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(picture).toHaveAttribute("src", first);
  await page.goto("/");
  await expect(card.locator("img")).toHaveAttribute("src", first);
});
