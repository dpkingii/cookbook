# Cookbook visual design

The look as built in December 2026. The reasons behind it are in `docs/superpowers/specs/2026-12-24-calm-redesign-design.md`.

## Who it is for

One person cooking on a normal weeknight. They walk through a recipe a step at a time, follow a picture, keep track of several timers, and tap with messy hands. The app is calm and professional, and the food drawings are the only colourful thing in it.

## Rules

1. **White and soft greys.** Pages are white. Drawings, fields and the step's timers sit on a grey tile. Lists are divided by hairlines.
2. **Tomato means live.** It marks progress, running and finished timers, the current tab and today. It is also the colour of what can be tapped in a line of text or numbers: text links, and the minus and plus of the servings stepper. It never fills a button and is never decoration.
3. **One main action per screen**, in the button colour. Everything else is outlined or quiet.
4. **Soft corners, no shadows.** Corners are 12 to 20px. No gradients, except the white fade where a long step scrolls under its timers.
5. **One typeface.** Size and weight do the work. No serif, no all-caps labels.
6. **The recipe's words are the recipe's.** The app adds a title above a step and never rewrites the step.
7. **What is needed at the stove stays in view.** Timers, Back and Next never scroll away.

## Tokens

Interface colours live only in `src/app/globals.css`.

| Token | Value | Used for |
|---|---|---|
| `--ink` | `#1b1c1a` | Text, check marks, focus rings |
| `--mute` | `#62665f` | Secondary text |
| `--tile` | `#f3f4f1` | Behind drawings and fields, the step's timers, the current page in the side rail |
| `--rule` | `#e3e5e0` | Borders, dividers, the empty part of a bar |
| `--live` | `#c43d22` | Rule 2 |
| `--live-tint` | `#fbede9` | Behind a finished timer |
| `--live-soft` | `--live` at 45% on white | Steps already done in the progress bar |
| `--button` | `--ink` | Main buttons, the chosen cuisine filter |
| `--bg`, `--surface` | `#ffffff` | Pages, cards |
| `--wash` | `--ink` at 6% | Hover, loading blocks |
| `--danger` | `#9b1c1c` | Form errors |

`--button` and `--live` are separate, so either can change alone. Text keeps a contrast of at least 4.5 to 1.

## Type

Figtree, 400 to 700. Shared classes are in `src/components/ui/styles.ts`; `label` is a utility in `globals.css`.

| Role | Size | Class |
|---|---|---|
| Page title | 28px bold, 36px on a laptop | `pageTitle` |
| Step title | 28px bold, 40px on a laptop | in `StepScreen` |
| Step text | 18px, 24px on a laptop | in `StepScreen` |
| Section heading | 18px bold | `heading` |
| Sheet and dialog title | 20px bold | |
| Large figure on a finish screen | 48px bold | `figure` |
| Body, buttons, recipe names | 16px, semibold for buttons and names | |
| Label | 14px medium, mute, sentence case | `label` |

Times and amounts use tabular figures, so a running timer does not jiggle.

## Components

| Piece | What it is |
|---|---|
| `buttonPrimary` | Filled, 52px high, 14px corners |
| `buttonGhost` | White with a hairline border, same size |
| `quietButton` | No border, mute text, 44px high, for Edit, Delete and Dismiss |
| `textLink`, `inlineLink` | Tomato text. Inside a sentence it is also underlined |
| `input` | Grey tile, 12px corners |
| `sheet`, `tile` | A white card with a hairline border, a grey ground. 16px corners |
| `DishPicture` | A still drawing of the last step that shows food, drawn as it scrolls into view. Its tile holds the space, so nothing moves |
| `RecipeList` | Pictures with a name and time: two columns on a phone, four on a wide laptop |

Touch targets are at least 44px. Keyboard focus is a 3px ink outline. Sheets rise from the bottom on a phone and sit in the middle on larger screens. Motion is short and stops when reduced motion is set.

## Layout and navigation

- Phone first. The column is `max-w-xl` with 20px sides.
- From 1024px, pages sit beside a side rail, up to `max-w-6xl` wide. `AppShell` does this; History passes `reading` for a narrower column.
- Phones have a bottom bar with **Home**, **Add** and **Profile**. The rail has the same three, then History, Skills and My recipes, which phones reach from Profile. The old `/cook` page redirects to Home, or to the full list when it carries a search.
- Cooking, the finish screens, log in and sign up have no navigation. On a phone the recipe page and the editor put their own action where the bottom bar sits, and the Add page has no bottom bar either.

## Screens

- **Home.** With no recipes of your own yet: a card to paste one or use a link, then the examples (the built-in recipes). After that: search, Pick up where you left off, your 7 newest recipes and a tile to add one, Cooked recently, Favourites, and one line that leads to the examples. See all opens My recipes.
- **Recipe.** Finished dish (your own newest photo of it once there is one, here and on its cards; with several, Change photo picks which, and picking the newest follows the newest again), name, time, steps and difficulty, ingredients with a servings stepper, and the steps as titles that open to their full text. The button stays in view on a phone and reads Start cooking, Resume cooking, or Cook it again. Under it, "Your cooks" is a row of dated photos, oldest first, then the last note. On a laptop the picture stays on the left.
- **Get everything out.** Ingredients to tick off, with the last note above them.
- **Cooking.** See below.
- **Finish.** A photo of the plate (or Skip), beside last time's when there is one; a rating and a note (or Skip); then the session's time and totals, the week, and the techniques used. One main button each, and the last one is Done, which goes Home. Running and finished timers stay above the photo and the rating. Saving stops them, so if one is still running it asks first: "Keep cooking" goes back to the steps with the photo, rating and note kept. A cook that was too fast to be real shows only its time and says it is not counted. A finished cook reopens on its recap for 15 minutes; after that, opening the recipe starts a new cook.
- **Add and the editor.** Paste text, give a link, or start from scratch. The editor is one short page: details, steps and ingredients, a row each. A row opens over the page, the whole screen on a phone and a window on a laptop, and Back closes it. An open step has its drawing, title, words, timers and ingredients, with heat, technique and cue under More; Next step goes through them in order. Saving with a problem opens the row it is in. A new recipe is kept on the device until it is saved or thrown away, and the Add page offers to finish it. Leaving with unsaved changes asks first.
- **Profile, History, Skills, My recipes.** Figures and hairline lists. Each says what will appear there while it is still empty.

## Cooking

- Header: close, which asks first while a timer is running, since timers only ring on this screen; recipe name, time spent against the recipe's estimate, Pause, and the step number. Running over the estimate is not a warning.
- Progress: one segment a step. The current one is thick and tomato, done ones are pale tomato. Tapping one goes to that step.
- Then the picture, the step's title, its words, the ingredients it uses with amounts, "Done when", and the technique and heat. Tapping the technique explains it.
- At the bottom: this step's timers, other timers, Back and Next. Next names the following step. While a timer you should wait for is running, Next becomes an outlined "Skip ahead anyway".
- A cook that is picked up again keeps the servings it was started with. It starts over 12 hours after the last tap, or after its last timer was due.
- Only the part above the timers scrolls. On a phone the picture shrinks to keep the title in view. On a laptop it fills the left side.
- The arrow keys move between steps, and Space goes to the next one.

A step's title is two to five words, an instruction in sentence case made of words from the recipe: "Fry garlic and chilies". A step without one shows the name of its only timer, or else its technique.

## Timers

- A step can have several timers, listed in the recipe's order. One or two take a full line each; three or more sit two to a line, so they all stay in sight. With large text they wrap, and the time is always readable in full. From an hour up it reads h:mm:ss.
- Every separate wait is its own timer. A range is one timer and so are alternatives.
- A timer is either one to wait for ("stay") or one that runs while the cook moves on ("background"). Both keep counting on other steps. The longest is 24 hours. A longer one saved before that limit stays in the recipe until someone removes it, but is left out of the cook.
- Timers from other steps sit in a row, soonest first, each with its time, a bar and its step's vessel. More than three scroll sideways. The vessel gives way when a card is narrow, as with three or more on a phone. Cancelling one of these small cards asks first; the full-size card on its own step does not.
- **Add a timer** offers 1, 3, 5, 10, 15 and 20 minutes. Such a timer is named by its length ("5 min timer"), and belongs to no step. A second one of the same length while the first runs is "5 min timer 2".
- A finished timer turns tomato, says "Time's up", chimes and vibrates, and stays until "Got it", on the finish screens too. It vibrates even when the browser allows no sound, which needs one tap after a reload. Screen readers hear it once.
- The second half of a double tap on a timer is ignored, because cards move as they are dismissed.
- Pausing stops every timer.

## Words

- Say what happened and what is next, in plain, encouraging sentences. No exclamation marks, mascots or confetti.
- Sentence case everywhere. A button says what it does: "Use this photo", "Leave without saving".
- An empty page says what will fill it. An error says what to try.

## Illustration

- Drawings sit straight on the tile, with no frame, ground or counter line. No paper grain, no halftone dots, no offset colour plate. Their colours come from `src/components/stage/palette.ts` and the recipe data, not from the tokens above.
- Vessels, tools and the stove are white with a 2 to 3px black outline. Flames are solid black shapes; heat shows in their number and size, never in colour.
- Food keeps the ingredient colours from the recipe data as flat fills with a black outline.
- A change of vessel slides in; the same vessel stays put from step to step. With reduced motion set, nothing slides or loops. Pictures in lists are always still.
- The step text can name an appliance, and it wins over the technique: "rice cooker" draws a rice cooker and "microwave" a microwave. Food stays in an appliance for rest steps ("leave it covered to steam") until a later step takes it out.
- A cutting step shows the result, not the cutting: each ingredient the step cuts sits across the front of the board as it should look once cut, and the knife lies along the front edge. Food cut in earlier steps waits smaller along the back. Nothing on the board moves.
- Food mise can draw (onions, shallots, garlic, ginger, scallions and other stalks, carrots, daikon, potatoes, broccoli, cauliflower, herbs, spinach, bok choy, cabbage, tomatoes, citrus, apples, meat, fish, shrimp, eggs, noodles, bean sprouts, bell peppers, chilies, mushrooms and tofu) is drawn by mise; anything mise doesn't know yet is a pile of token pieces shaped by the cut. Which food is which comes from mise's own catalog (`match(name)`, longest keyword wins), so stocks, juices, pastes and ground spices are never drawn as the meat, fruit or root they are named after. The cut is read from the sentence naming the ingredient ("into strips, then small dice" ends diced).
- The front row shares one scale, as close as it can get while the biggest pile fits its slot, so sizes stay true to each other: a garlic clove is still readable and scallion rings are bigger than a pinch of minced garlic.
- In the pan, pot, oven, bowl and on the plate, food mise can draw is strewn as mise pieces at true size (8 units a centimetre, so a 28 cm pan holds pieces at their real scale), cut the way its board step said. Heat cooks them (past a quarter of a heated step) and browns them with time; a pot of water or the microwave only softens them. Long pieces such as meat slices lie down along the pan. Only tomatoes cook down into sauce: peas, chickpeas, lemons and broccoli share their round token but stay pieces, and water cooked with the food turns into a clear glaze rather than staying blue. Herbs and spinach added straight to a dish ("torn basil") go in as picked leaves, not whole sprigs. Noodles and pasta heap in the pan and on the plate at true size: a dry bundle until they have cooked (fresh noodles start soft), then a tangle that soaks up the sauce they are tossed in. Strands mise doesn't know stay a plain tangle, drawn lighter and underneath when noodles share the pan. Eggs are drawn by mise too: beaten egg sets into scrambled curds in a pan and into ribbons in a pot of broth (and in the bowl of soup); on its own, as steamed egg, it stays a custard. A garnish showers down as real pieces of it (scallion rings, chopped cilantro, a few torn parsley leaves) and lands on the food, or on top of a noodle nest or a heap of rice. Two variants per ingredient are drawn once and reused, mirrored and turned a little, so the stage stays quick while timers tick.
- The knife's curved edge faces the food and the board; the straight spine is on top.
- Ingredients are drawn as what they become, not as their token shape alone. Eggs share the round token with tomatoes, but heat sets them into yellow curds rather than reducing them to sauce. A grain measured by the cup (rice) is the body of the dish: a heap in the pan that soy turns golden, a moulded dome when the step says to pack or flip it, and a porridge when it was cooked in water or stock.
