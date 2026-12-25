# Calm redesign, several timers, step titles

Status: waiting for approval. Mockups: "Round 3: color" at https://claude.ai/artifact/YZvJQzDSyuVHSYKpkPGaGa

## Why

The app is for one person cooking on a normal weeknight. They want to walk through a recipe a step at a time, follow a picture, and keep track of several timers. Today the pictures only appear once a recipe is open, a step can hold one timer, and steps can fill the screen with text. The look should be calm and professional, with the food drawings as the only colourful thing.

## Goals

1. Every screen uses the new look: white, soft greys, one typeface (Figtree), black buttons, tomato for what is live.
2. A cook can run several timers at once: more than one from the same step, plus ones they add themselves.
3. Every step has a short title above the recipe's own words.

## Not doing

- Changing the drawings, rewriting the recipe's words, dark mode, or alarms while the phone is locked (a web page can't do that reliably).
- Removing streaks, skills, history or photos. They stay under Profile in the new look.

It fails if it looks nice but is slower to use with messy hands, or if a cook in progress or an old history page breaks.

## What the user decided

- Audience: themselves, on a weeknight. Step by step, a visual, several timers, tapping through steps as they finish.
- Professional and calm; the bold round was rejected. Not green. "Black is fine for now", so colours must be easy to change.

## Look

| Token | Value | Used for |
|---|---|---|
| ink | `#1B1C1A` | Text, main buttons |
| mute | `#62665F` | Secondary text |
| tile | `#F3F4F1` | Behind drawings, search, the step timer |
| line | `#E3E5E0` | Borders, dividers |
| live | `#C43D22` | Progress, running timers, a finished timer, small links |
| live tint | `#FBEDE9` | Behind a finished timer |

Corners 12 to 20px. No hard shadows, all-caps labels, serif or per-room pastels. Colours live only in `globals.css`. The main button and the live colour are separate tokens, so either can change alone. `docs/design.md` is rewritten to match.

## Screens

- **Navigation:** Home, Add, Profile. The Cook tab goes away: its search, resume, recent and favourites move to Home, and `/cook` redirects there. The laptop keeps its side rail.
- **Home:** search, Add from a link, pick up where you left off, then recipes with a drawing of the finished dish, 12 at a time. Cuisine filters move to the full list behind See all.
- **Recipe:** finished dish, time, steps, servings, ingredients, and a Start cooking button that stays in view. "Your cooks" and notes stay below.
- **Cooking:** picture, title, the recipe's words, ingredients with amounts, this step's timers, other timers, Back and Next. Next names the following step. A laptop shows the picture on the left and the rest on the right. Long steps scroll above the timers and buttons, which stay put.
- **Everything else** (get-everything-out list, finish flow, editor, import, profile, history, skills, log in) keeps its layout and takes the new look.

## Several timers

- A step holds a list of timers instead of one, each with a length, a name, and whether you can move on while it runs.
- The importer returns every separate wait in a step. A range such as "2-3 minutes" is one timer. Alternatives ("20 minutes, or 40 in the oven") are not separate waits.
- The cook can add their own from 1, 3, 5, 10, 15 or 20 minutes. It is named "Timer" and belongs to no step.
- Other running timers sit in a row, soonest first, each with the drawing of its step's vessel. The row scrolls sideways past three. Finished ones move to the front and stay until "Got it". The existing sound and vibration are reused.
- The editor can add, change and remove a step's timers.

## Step titles

- The importer writes a title of two to five words for each step, using only words found in the recipe, in the style of "Fry garlic and chilies".
- With no title (typed by hand, or the old parser), the step shows its technique, such as "Slice". The editor can change a title.

## Data

- `recipe_steps` gains `title`. Timers move to a new `step_timers` table, and the migration copies the existing ones in. The old timer columns stay until the new version is live, so the current live version keeps working meanwhile.
- Cooks are stored as a copy of the recipe plus a log of events. Old copies hold a single `timer`; they are read as a list of one. Old event logs must replay to the same result.
- Existing imported recipes get titles and extra timers from a small Haiku request that sends only the step text and changes nothing else, so pictures and edits are kept. The local database is backed up first. The 12 built-in recipes are updated in the seed.

## Approaches considered

1. **Change the app in place, in stages (recommended).** Shared colours and buttons first, then timers and titles, then each screen. The app works after every stage. Trade-off: for a short while some screens have new colours on an old layout.
2. **Build the new version beside the old one and switch at the end.** Nothing looks half done, but there are two copies of every screen to keep in step.
3. **New look only, timers later.** Quickest to see, but the cooking screen would be built twice.

## Order of work

1. Colours, type, buttons, navigation.
2. Titles and timer lists: database, importer, editor, saved cooks.
3. Cooking screen, phone and laptop.
4. Home and recipe page.
5. Remaining screens, then `docs/design.md`.
6. Add titles and timers to the saved recipes.

## How we know it works

- Existing tests pass; new ones cover two timers in one step, added timers, pausing with several running, and replaying an old cook.
- 20 multi-time steps labelled by hand before the prompt is written: at least 85% get the right timers.
- The existing picture score stays at 95% or better.
- A full cook in a browser, phone and laptop size, with three timers running. Text contrast is at least 4.5 to 1.
- Home stays quick with a drawing on every card: each is 40 to 90 KB of markup, so they are saved as small images or loaded as they scroll into view.

## Left to the builder

File layout, component names, how dish drawings are cached, and animation details. Motion stays subtle and respects the reduced-motion setting.
