# Calm redesign, several timers, step titles: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the cookbook app a calm, professional look, let a cook run several timers at once, and put a short title on every step.

**Architecture:** Shared tokens and class strings change first, so every screen picks up the look. Then the recipe model moves from one `timer` per step to a `timers` list plus an optional `title`, followed by the importer, the editor and each screen. Old saved cooks are normalised when read.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind 4, Prisma 6, Postgres, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-24-calm-redesign-design.md`. Mockups: `docs/superpowers/mockups/*.png`.

## Global Constraints

- **Never call a paid or remote model.** Do not run `import-site.ts --llm`, `audit-*.ts`, or anything else that reaches Anthropic or Gemini, and do not import a recipe through a running app that has an API key. Start any server with `ANTHROPIC_API_KEY= GEMINI_API_KEY=`.
- Work only in `/Users/nickpeng/Documents/Code/repos/cookbook-calm`, on branch `calm-redesign`. Never push, never touch `/Users/nickpeng/Documents/Code/repos/cookbook`, never use a `neon.tech` database. Do not stop servers on ports 3000 or 3001; use 3100 for your own and stop it afterwards.
- Every command needs `export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"`.
- Tokens: ink `#1B1C1A`, mute `#62665F`, tile `#F3F4F1`, line `#E3E5E0`, live `#C43D22`, live tint `#FBEDE9`. Hex values for the interface appear only in `src/app/globals.css`. The main button colour and the live colour are separate tokens.
- One typeface, Figtree. Corners 12 to 20px. No hard shadows, all-caps labels, serif, or per-room pastels.
- Text contrast at least 4.5:1. Touch targets at least 44px. Motion respects `prefers-reduced-motion`.
- `src/vendor/mise` and the drawings in `src/components/stage/stations` and `food.tsx` do not change.
- Recipe text stays word for word.
- No comments except a non-obvious "why". No speculative options. Match the existing code style. Small commits, plain messages in the style of `git log`.
- Before each commit: `npx tsc --noEmit`, `npx eslint src scripts e2e` and `npx vitest run`, run in parallel.

## Review Focus

1. A cook saved before this change (snapshot with `timer`, events without the new fields) opens in history and resumes with the same timers. (Task 2)
2. Pausing with three timers running, one of them added by hand, freezes all three and resuming shifts all three equally. (Task 3)
3. A recipe whose steps have no titles or timers still shows a sensible heading everywhere. (Tasks 2 and 6)
4. A very long step, such as step 1 of the green beans, scrolls without hiding the timers or Next on a 390x844 screen. (Task 6)
5. Two timers finishing at the same second both show and both need their own "Got it". (Tasks 3 and 6)

---

### Task 1: The calm look in shared styles

**Files:** Modify `src/app/globals.css`, `src/app/layout.tsx`, `src/components/ui/styles.ts`, `src/components/site/AppShell.tsx`, `src/components/site/focus.ts`, `src/components/cook/focus.ts`, and every file using the removed names.

**Interfaces, produces:**
- CSS variables `--bg` (white), `--surface` (white), `--ink`, `--mute`, `--tile`, `--rule` (the line colour), `--live`, `--live-tint`, `--button` (equals ink), `--wash`, `--danger`. `--tomato`, `--mint`, `--sky`, `--pink`, `--lilac`, `--room` and `data-tone` are gone.
- Utilities `sheet` (white, 1px `--rule` border, 16px corners, no shadow) and `tile` (`--tile` background, 16px corners). `label-caps` becomes `label` (14px, weight 500, `--mute`, sentence case). `tag` becomes a small rounded label on `--live-tint` with `--live` text.
- `buttonPrimary` (min height 52px, 14px corners, `--button` background, white, weight 600), `buttonGhost` (white, 1px `--rule`, same shape), `textLink` (`--live`, weight 600, no underline until hover), `input` (`--tile` background, 12px corners), `display` and `figure` in Figtree 700 and 600.
- `AppShell({ children, reading })`: no `tone`.

- [ ] Load Figtree (400, 500, 600, 700) through `next/font/google`; drop Inter and Newsreader. Remove `font-serif` use.
- [ ] Change the tokens, utilities and class strings above. Remove `Tone`, `STATION_TONE` and all `data-tone`.
- [ ] Sweep every remaining use of a removed name, and visible hard-coded styles that break the constraints (square boxes, `border-2`, offset shadows, `uppercase`, hover translate).
- [ ] Verify: `grep -rnE "label-caps|font-serif|data-tone|--(tomato|mint|sky|pink|lilac|room)\b|uppercase|shadow-\[" src --include='*.tsx' --include='*.ts' --include='*.css'` prints nothing outside `src/vendor` and `src/components/stage`.
- [ ] Verify by screenshot at 390x844 and 1280x800 that `/`, `/profile`, `/login` and a recipe page are readable. Commit.

### Task 2: Step titles and timer lists in the model and database

**Files:** Modify `src/lib/recipe/types.ts`, `prisma/schema.prisma`, `src/lib/db/mapping.ts`, `src/lib/recipes/{form,edit,validate}.ts`, `src/lib/sessions/*`, `src/lib/player/*`, `src/lib/import/*`, `src/components/stage/**` (timer reads only), `scripts/**`, `prisma/seed.ts`, and callers. Create `prisma/migrations/20261225030000_step_timers/migration.sql`, `src/lib/recipe/legacy.ts` and `src/lib/recipe/legacy.test.ts`.

**Interfaces, produces:**
```ts
interface Step { title?: string; timers: StepTimer[]; /* `timer` is gone; the rest is unchanged */ }
// src/lib/recipe/types.ts
export function titleOf(step: Step): string; // title, else the label of its only timer, else the technique's display name
// src/lib/recipe/legacy.ts
export function normalizeRecipe(stored: unknown): Recipe; // a snapshot step with `timer` becomes timers: [timer]; with neither, timers: []
// TimerStarted event and Timer gain:
timerIndex?: number; // which of the step's timers; absent means 0
// player command
export const startStepTimer = (ctx: CommandContext, timerIndex = 0) => PlayerEvent[];
// form
interface TimerForm { key: string; minutes: string; seconds: string; mode: "stay" | "background"; label: string }
interface StepForm { title: string; timers: TimerForm[]; /* the timerOn/timerMinutes/... fields are gone */ }
```
- Table `step_timers(id uuid pk, step_id uuid fk cascade, position int, seconds int, mode timer_mode, label text)`, model `StepTimer`; column `recipe_steps.title text null`. The migration copies existing timers in and leaves the old columns. Reading prefers `step_timers` rows and falls back to the old columns when there are none, for a recipe saved by the old version after the migration. Writing uses only the table.

- [ ] Write failing tests: `titleOf` for all four cases (title; one timer; two timers and no title gives the technique; neither); `normalizeRecipe` for old, new and timerless steps; mapping round trip of two timers and a title; mapping fallback to the old columns; a form round trip with two timers; an old event log plus an old snapshot replaying to the same state as before.
- [ ] Implement the types, migration, mapping, form, validation and every read of a snapshot. Total timer seconds in `summary`, and anywhere else that sums, include every timer in a step.
- [ ] In UI files make only the change needed to compile and behave as today with `timers[0]`; Tasks 5 and 6 redo them.
- [ ] Apply the migration to `cookbook_dev` with `npx prisma migrate deploy` (check first that `.env.local` points at localhost) and to `cookbook_test` with psql. Verify that the count of `step_timers` equals the count of non-null `timer_seconds`.
- [ ] Commit in two or three parts, each compiling.

### Task 3: Several timers in the player

**Files:** Modify `src/lib/player/{events,commands,reducer,selectors,index}.ts` and tests, `src/lib/sessions/*` where events are validated or described.

**Interfaces, produces:**
```ts
// TimerStarted.stepIndex and Timer.stepIndex become number | null; null is a timer the cook added
export const addTimer = (ctx: CommandContext, seconds: number, label?: string) => PlayerEvent[]; // label defaults to "Timer", mode "background"
export function timersForStep(state: PlayerState, stepIndex: number): (Timer | null)[]; // latest per timerIndex, as long as the highest started index + 1
export function otherTimers(state: PlayerState): Timer[]; // running or ringing and not of the current step; ringing first, then soonest
```
- `timer_started` is refused only when the same step and the same `timerIndex` already has one running or ringing.
- `stepProgress` follows the current step's running timer that ends last; with none running, the latest that finished.
- `hasUnfinishedStayTimer` is true when any of the step's timers is a running "stay".

- [ ] Write failing tests: two timers of one step run together; the same one cannot start twice; an added timer runs, rings, is acknowledged and is cancelled; `addTimer` refuses 0 seconds; pausing with three running shifts all three by the same amount; two finishing in one `tick` both ring and are acknowledged separately; `otherTimers` order; an added timer survives a reload through session ingest and `replay`; the history timeline names an added timer without a step.
- [ ] Implement, make them pass, commit.

### Task 4: Importer writes titles and every wait

**Files:** Modify `src/lib/import/{llm,steps,consolidate,draft}.ts` and tests, `scripts/lib/{ground-truth,audit-rules}.ts`. Create `src/lib/import/annotate.ts`, `src/lib/import/annotate.test.ts`, `scripts/add-titles.ts`.

**Interfaces, produces:**
```ts
// StepsSchema step: title: z.string(); timers: z.array(timer object) replaces timer
export function acceptTitle(title: string, recipeText: string): string | undefined; // trimmed, no final period; undefined when empty, over 40 characters, or using a content word that is not in the recipe
// annotate.ts
export function applyAnnotations(recipe: Recipe, answer: { steps: { title: string; timers: StepTimer[] }[] }): Recipe; // sets title and timers only; throws when the step counts differ; keeps existing timers when the answer has none for that step
```
- Prompt, title: two to five words, an instruction in sentence case like "Fry garlic and chilies", using only words from the recipe.
- Prompt, timers: every separate wait gets its own timer, in order. A range is one timer at its upper end. Alternatives such as "20 minutes, or 40 in the oven" are one timer, the first. A time that only describes something ("the 5 minute broth") is not a timer.
- `acceptTitle` ignores the small words a, an, the, and, with, in, to, of, for, until, on, and compares by stem so "frying" matches "Fry".
- `scripts/add-titles.ts --owner <email>`: without `--yes` it only prints how many recipes it would send and exits. With `--yes` it sends step text for recipes lacking titles, 4 at a time, and applies `applyAnnotations`. It refuses any database host that is not localhost.

- [ ] Write failing tests with canned answers (no network): two waits give two timers; a title with an unknown word is dropped; `applyAnnotations` keeps scene, uses, cue and text identical; it throws on a count mismatch.
- [ ] Implement. Run `scripts/add-titles.ts` only without `--yes`. The prompt cannot be scored now, because no model calls are allowed; say so in the report. Commit.

### Task 5: Editor for titles and timers

**Files:** Modify `src/components/editor/{StepCard,StepTimer,StepsSection,LivePreview,RecipeEditor}.tsx`, `src/lib/recipes/edit.ts` and tests.

**Interfaces:** Consumes `TimerForm`, `StepForm.title` and `titleOf`. Produces in `edit.ts`: `addStepTimer(form, stepKey)`, `removeStepTimer(form, stepKey, timerKey)`, `updateStepTimer(form, stepKey, timerKey, patch)`, matching the existing style of that file.

- [ ] Write failing tests for the three functions.
- [ ] Title field above the step text, labelled "Short title", with the fallback from `titleOf` as its placeholder. Timers are a list of rows (minutes, seconds, name, "You can move on while it runs") with "Add a timer" and a remove button on each.
- [ ] Verify in a browser at 390 and 1280: add two timers and a title, save, reopen, both are kept. Commit.

### Task 6: The cooking screen

**Files:** Modify `src/components/cook/{CookPlayer,StepScreen,StepBar,TimerDock,StepIngredients,StepProgress,CookClock}.tsx`. Create `src/components/cook/{StepTimers,TimerRow,AddTimer}.tsx`. Update `e2e/cook.spec.ts`.

**Interfaces:** Consumes `titleOf`, `timersForStep`, `otherTimers`, `startStepTimer(ctx, i)`, `addTimer`, `cancelTimer`, `acknowledgeTimer`.

Match `Cook3-1.png`, `Cook3-2.png`, `Cook3-sheet.png` (phone) and `CookLaptop-1.png`, `CookLaptop-2.png`.
- Top: close (back to the recipe), recipe name, "4/9", thin progress bar in `--live`. Pause, the cook clock and jumping to any step stay reachable; the jump targets are the progress bar's segments.
- Picture on a `tile`, then `titleOf` as the `h1`, the step's text at 18px on a phone and 24px on a laptop, ingredients in a wrapping line with bold amounts, and "Done when" when there is a cue. When the title is only a fallback technique name, show it all the same.
- This step's timers: one `tile` row each with name, time, and Start, Cancel or "Run again". The session's Pause pauses all of them.
- Other timers in a row under them: name, time left, a thin `--live` bar, and a small still drawing of their step's vessel (none for an added timer). Finished ones come first as "Soup is ready" with "Got it", on `--live-tint` with a `--live` border. More than three scroll sideways. A `+` opens "Add a timer" with 1, 3, 5, 10, 15 and 20 min; Escape and a close button dismiss it, and focus returns to `+`.
- Footer: Back, and "Next step" with the next step's title beneath it. The last step says "Done cooking". The "Skip ahead anyway" guard stays.
- The step's words scroll; timers and footer stay put. Laptop: picture left, everything else right.

- [ ] Update the end-to-end test first: names above, one step timer plus two added timers running at once, a reload keeps them, "Got it" dismisses one, a step with a long text keeps Next in view at 390x844.
- [ ] Implement, run `npx playwright test`, compare screenshots with the mockups at both sizes, commit.

### Task 7: Home, navigation and dish pictures

**Files:** Modify `src/app/(home)/page.tsx`, `src/app/cook/page.tsx`, `src/components/site/{MainNav,RecipeList,SearchField}.tsx`, `src/lib/db/browse.ts`. Create `src/components/site/DishPicture.tsx`, `src/app/recipes/page.tsx`.

**Interfaces, produces:** `DishPicture({ recipe }: { recipe: Pick<Recipe, "ingredients" | "steps"> })`, a still drawing of the last step whose vessel shows food; `listDishRecipes(ids: string[]): Promise<Map<string, Recipe>>` in `browse.ts`.

Match `Home3-1.png`.
- Bottom bar: Home, Add (`/recipes/new`), Profile, with the current one in `--live`. Side rail on laptops: Home, Add, Profile, then History, Skills, My recipes.
- Home: heading "What are you cooking?", search ("Search N recipes"), "Add from a link", "Pick up where you left off" when there is a cook in progress, recently cooked and favourites when there are any, then "Your recipes" with 12 picture cards and "See all". Guests see "Recipes".
- `/recipes` lists everything with search, cuisine filters and paging. `/cook` redirects to `/`, keeping `q` by going to `/recipes?q=`.
- Pictures load as they come into view and never animate.

- [ ] Write failing tests for `listDishRecipes` (only visible recipes; empty input) and update the end-to-end navigation test.
- [ ] Implement. Verify with `cookbook_dev` (209 recipes) that Home's HTML is under 500 KB and nothing shifts as pictures load. Compare screenshots at both sizes. Commit.

### Task 8: Recipe page

**Files:** Modify `src/app/recipes/[id]/page.tsx`, `src/components/cook/{HeroStage,ServingsStepper}.tsx`, `src/components/editor/{FavoriteButton,DeleteRecipe}.tsx`.

Match `Recipe3-1.png`: dish picture on a tile with back and favourite buttons over it, title, "From …" linked to the source, "25 min · 9 steps · Medium", ingredients with the servings stepper, then the steps as a list of titles, then "Your cooks". "Start cooking" (or "Cook it again") stays at the bottom of the screen on phones. Edit and Delete sit in a quiet row for the owner. On a laptop the picture is on the left and stays in view.

- [ ] Update the end-to-end test for the button name, implement, compare screenshots at both sizes, commit.

### Task 9: The remaining screens, seed and design notes

**Files:** Modify `src/components/cook/{MiseScreen,Finish*,Footer}.tsx`, `src/components/{stats,photo,technique,editor}/*`, `src/app/{profile,history,skills,my}/**`, `src/app/(auth)/*`, `prisma/seed.ts` and its data, `docs/design.md`, `README.md`.

- [ ] Go through every page at 390 and 1280 and bring it to the look of the mockups: spacing, corners, hierarchy, one main button per screen. Layout and wording stay unless they break the constraints.
- [ ] Write a title for every step of the 12 built-in recipes, and list a step's separate waits where it has more than one. Titles use words from the step. Do not reseed the database; add `scripts/update-seeded.ts`, which sets titles and timers on the existing public recipes in a localhost database by title and position, and run it on `cookbook_dev`.
- [ ] Rewrite `docs/design.md` to describe the new look and remove the old rules. Update the README where it describes screens or timers.
- [ ] Run the end-to-end tests. Commit in small parts.
