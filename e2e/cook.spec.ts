import { expect, test, type Page } from "@playwright/test";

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

/** Signs up a member, writes a recipe in the editor and starts cooking it. Teardown deletes both. */
async function startOwnRecipe(page: Page, step: { text: string; timers: [name: string, minutes: number][] }) {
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
  await editor.getByLabel("What to do").first().fill(step.text);
  for (const [n, [name, minutes]] of step.timers.entries()) {
    await editor.getByRole("button", { name: "Add a timer to step 1" }).click();
    await editor.getByLabel(`Minutes, timer ${n + 1}`).fill(String(minutes));
    await editor.getByLabel(`Name, timer ${n + 1}`).fill(name);
  }
  await editor.getByRole("button", { name: "Save recipe" }).click();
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
  await expect(editor.locator("svg").first()).toBeVisible();
  await editor.getByRole("button", { name: "Save recipe" }).click();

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
  await page.getByRole("link", { name: "Add from a link" }).click();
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
  await page.getByRole("link", { name: "Add from a link" }).click();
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
    const before = [await box(`${blocks} .grid >> nth=0 >> div >> nth=0`), await box(`${blocks} .grid >> nth=0 >> div >> nth=1`), await box(`${blocks} .grid >> nth=1 >> .tile`)];
    const title = await box(`${blocks} div >> nth=0`);
    load();
    const heading = page.getByRole("heading", { level: 1, name: "What are you cooking?" });
    await expect(heading).toBeVisible();
    const after = [await box("main input[type=search]"), await box("main a[href*='from=link']"), await box("main li .tile")];
    for (const [i, place] of after.entries()) for (const side of ["x", "y", "w", "height"] as const) expect(Math.abs(place[side] - before[i][side]), `${i} ${side}`).toBeLessThanOrEqual(1);
    expect((await box("main h1")).height).toBe(title.height);
  });
}

test("dish pictures are drawn as they come into view, without moving the page", async ({ page }) => {
  await page.goto("/");
  const pictures = page.getByRole("region", { name: "Recipes", exact: true }).getByRole("listitem");
  await expect(pictures.first().locator("svg").first()).toBeVisible();
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await expect(pictures.last().locator("svg")).toHaveCount(0);
  await pictures.last().scrollIntoViewIfNeeded();
  await expect(pictures.last().locator("svg").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
});
