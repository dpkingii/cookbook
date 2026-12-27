# Cookbook

Recipes you play, one step at a time.

**Try it live: [cookbook-eight-jet.vercel.app](https://cookbook-eight-jet.vercel.app)**. You can cook as a guest, no sign-up needed.

Cooking mode puts a single step on screen: a short title, a drawing of what is in the pan, the recipe's own words and the timers it needs. Timers keep running while you move on to the next step. Every cook is recorded as a log of events, and the skills page is computed from what you actually cooked.

## What it does

- **Cooking mode.** A checklist of ingredients to get out, then one step per screen: the animated scene, a title of a few words, the recipe's text, the amounts that step uses, a doneness cue and its timers. Back and Next stay in view however long the step is, and the arrow keys work too. The screen stays awake.
- **Animated scenes for any recipe.** Each step has a technique (chop, whisk, sauté, simmer, roast and fifteen more). The scene is one of the hand-drawn SVG vessels (board, bowl, pan, pot, sheet pan, oven, plate and more) with the food that is in it at that point. An imported recipe states the vessel and contents of each step; for one typed by hand they are guessed from the techniques. Either can be corrected in the editor.
- **Several timers at once.** A step can have more than one timer, and you can add your own from 1 to 20 minutes. Timers from other steps stay in a row above the buttons, soonest first. A finished one chimes, vibrates and waits for "Got it". A timer stores the time it ends, so it survives a reload or a sleeping phone.
- **Import.** Paste a recipe as text or give a link to a page with schema.org recipe data. The importer works out ingredients, step titles, techniques, heat, timers and doneness cues, then opens the result in an editor where each step shows its drawing. With an `ANTHROPIC_API_KEY`, Claude Haiku reads the steps. A step that is not word for word from the recipe is flagged in the editor, and a title with words from outside the recipe is dropped. Haiku reads at most 5 recipes per account and 25 in all in any 24 hours, for members only (`src/lib/import/allowance.ts`). Without a key, past a limit, for a guest, or when the API can't be reached, a rule-based parser takes over; it finds at most one timer per step and writes no titles.
- **Home.** Search, cooks to pick up where you left off, recent and favourite recipes, and a drawing of the finished dish on every card.
- **History and skills.** Finished cooks appear in your history with a step-by-step timeline. The skills page shows which techniques you have practised, cuisine proficiency, a weekly streak and recipes that would teach you something new.
- **Accounts.** You can cook as a guest. Signing up moves the guest's history, recipes and favourites to the new account.

## How it works

```mermaid
flowchart LR
  subgraph Browser
    UI[Cooking screens] --> R[Player reducer]
    R --> LS[(localStorage)]
    R --> OB[Outbox]
  end
  OB -- "POST events (idempotent)" --> API[/api/sessions/]
  subgraph Server
    API --> EV[(session_events)]
    API -- "on finish: replay" --> R2[Same reducer]
    R2 --> SUM[(cooking_sessions summary)]
    SUM --> ST[Stats] --> PG[History and skills pages]
  end
```

- **One reducer, two places.** `src/lib/player` is a pure function, `(state, event) => state`, with no clock and no I/O. The browser runs it live. When a session finishes, the server replays the stored events through the same code and writes the summary itself, so it never trusts totals sent by the client.
- **Events are append-only.** Each event gets its id in the browser. Sending a batch twice inserts nothing new, so retries after a dropped connection are safe. A reload replays the events and puts you back on the same step with the timers intact.
- **History does not change.** A session stores a snapshot of the recipe it was cooked from, so editing or deleting a recipe later leaves past cooks as they were.
- **Skills are derived.** A session only counts if it took a plausible share of the recipe's timer time, so tapping through a recipe earns nothing.

| Path | What is there |
|---|---|
| `src/lib/player` | Event types, reducer, commands, selectors |
| `src/components/stage` | The animated stations and ingredient tokens |
| `src/components/cook` | Cooking mode screens and the session hook |
| `src/lib/import` | Text and schema.org parsing into structured steps |
| `src/lib/sessions`, `src/lib/stats` | Event ingestion, replay, and the numbers on the skills page |
| `src/lib/db` | Recipe queries and the mapping between rows and app types |
| `src/lib/auth` | Better Auth setup, guest users and account hand-over |
| `prisma` | Schema, migrations and seed |
| `scripts` | Bulk import of a site's recipes, and step titles for recipes already saved, both for a local database only |
| `docs/design.md` | The look: tokens, type, components, screens, timers and wording |

## Running it locally

You need Node 22 and Postgres 16. `docker compose up -d` starts a Postgres if you don't have one.

```bash
npm install
cp .env.example .env.local      # then set DATABASE_URL and BETTER_AUTH_SECRET
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Open http://localhost:3000. The seed adds twelve public recipes and a demo account; its email and development password are constants at the top of `prisma/seed.ts`.

Seeding again deletes the built-in recipes and creates new ones. To bring the ones in a local database up to date with the titles and timers in the code, and change nothing else, run:

```bash
npx tsx scripts/update-seeded.ts          # shows what would change
npx tsx scripts/update-seeded.ts --yes    # writes it
```

`/stage-lab` shows every animated scene at each stage of progress.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm test` | Unit and integration tests (integration tests use a `cookbook_test` database and skip if it is unreachable) |
| `npm run e2e` | End-to-end tests in your installed Chrome, against a production build and their own `cookbook_e2e` database, which is rebuilt each run. API keys are blanked, so no test calls a model |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm run build` | Production build |

If the development server crashes with "Next.js package not found", delete the `.next` folder and start it again.

## Deploying

The app runs on Vercel with a Neon Postgres database.

```bash
DATABASE_URL="<direct Neon URL>" npx prisma migrate deploy   # first, after a schema change
npx vercel deploy --prod                                     # then build and release
```

Migrate first: the new version reads new columns and tables from its first request, and fails without them.

Vercel holds two production variables: `DATABASE_URL` (Neon's pooled connection string) and `BETTER_AUTH_SECRET`. The site address comes from Vercel, so `BETTER_AUTH_URL` is only needed locally. Run migrations against Neon's direct (non-pooled) address, which is the pooled one without `-pooler` in the host. The seed skips the demo account on any database that is not local.

## Ingredient drawings

Food on the cutting board is drawn by mise, a separate ingredient-drawing library in `../mise`. It isn't published yet, and Vercel builds from this folder alone, so its source is copied into `src/vendor/mise`. After changing mise, copy it again:

```bash
node scripts/sync-mise.mjs
```

`src/vendor/mise/VERSION.md` records which mise commit the copy came from. Don't edit the copy; change mise and sync.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Motion, Prisma 6, Postgres, Better Auth, Zod, Vitest.

## Recipe credits

Nine of the seeded recipes are adapted from [Made With Lau](https://www.madewithlau.com/), with quantities from the originals and steps rewritten for the player. Each one links to its source page. Imported recipes are private to the account that imported them.

## Plan

`PLAN.md` has the design reasoning and the milestone list.
