import type { Technique } from "../../src/lib/recipe/types";

/**
 * Fresh test set: 9 recipes from sites neither importer was tuned on, labelled one sentence at a time. Claude drafted
 * the labels, after seeing each importer's technique list per recipe but not its step text; "// ?" marks the ones it was unsure of, for a person to check.
 * Each label is the technique a beginner practises in that sentence, or "skip" for a sentence that isn't an
 * instruction (a tip, a yield, storage advice). A sentence that only continues the one before ("Set aside.",
 * "Stir occasionally.") takes that sentence's technique.
 *
 *   board: chop, mince, slice, season     bowl: whisk, fold, knead, marinate
 *   pan:   saute, sear, fry               pot:  boil, simmer, drain
 *   oven:  roast, bake, broil             rest: rest, chill, plate
 *
 * Allrecipes is missing: it answers our importer with 403, so it can only come in as pasted text.
 */
export const FRESH_LABELS: Record<string, [sentence: string, technique: Technique | "skip" | ""][]> = {
  // Marcella Hazan’s Tomato Sauce
  "cooking.nytimes.com/recipes-1015178-marcella-hazans-tomato-sauce": [
    // step 1
    ["Combine the tomatoes, their juices, the butter and the onion halves in a saucepan.", "simmer"], // ?
    ["Add a pinch or two of salt.", "season"],
    // step 2
    ["Place over medium heat and bring to a simmer.", "simmer"],
    ["Cook, uncovered, for about 45 minutes.", "simmer"],
    ["Stir occasionally, mashing any large pieces of tomato with a spoon.", "simmer"],
    ["Add salt as needed.", "simmer"],
    // step 3
    ["Discard the onion before tossing the sauce with pasta.", "plate"],
    ["This recipe makes enough sauce for a pound of pasta.", "skip"],
  ],
  // Sheet-Pan Salmon and Broccoli With Sesame and Ginger
  "cooking.nytimes.com/recipes-1020765-sheet-pan-salmon-and-broccoli-with-sesame-and-ginger": [
    // step 1
    ["Heat the oven to 425 degrees.", "roast"],
    ["In a small bowl, whisk 3 tablespoons sesame oil with the soy sauce, vinegar, honey, ginger and garlic until smooth.", "whisk"],
    ["Set the glaze aside.", "whisk"],
    // step 2
    ["Place the broccoli florets and 1 ½-inch scallion segments on a sheet pan.", "roast"],
    ["Drizzle with 1 tablespoon olive oil and the remaining 1 tablespoon sesame oil.", "season"],
    ["Sprinkle with ½ teaspoon salt and ¼ teaspoon black pepper, toss well and roast for 5 minutes.", "roast"],
    // step 3
    ["While the broccoli and scallions roast, place the salmon fillets on a plate and pat dry with paper towels.", "season"], // ?
    ["Brush all over with olive oil and sprinkle with salt and pepper.", "season"],
    // step 4
    ["Toss the broccoli and scallions and move to the edges of the pan, clearing spaces in the center for the salmon fillets.", "roast"],
    ["Place the salmon fillets, evenly spaced, on the center of the pan.", "roast"],
    ["Brush the fillets generously with the glaze.", "season"],
    // step 5
    ["Return the pan to the oven and roast until the salmon is cooked through but still slightly rare in the center, about 12 minutes.", "roast"],
    // step 6
    ["Squeeze the lime over the broccoli and sprinkle with salt.", "plate"],
    ["Scatter the sliced scallions and sesame seeds over the salmon, and serve hot.", "plate"],
  ],
  // Tofu and Broccoli Fried Rice
  "cooking.nytimes.com/recipes-1022870-tofu-and-broccoli-fried-rice": [
    // step 1
    ["In a 12-inch nonstick skillet, heat 1 tablespoon of oil over medium.", "saute"],
    ["Add 1 tablespoon of the garlic and 1 teaspoon of the ginger, and stir until fragrant, 30 seconds.", "saute"],
    ["Add soy sauce, sugar and tofu, and season with salt and pepper.", "saute"],
    ["Cook, stirring occasionally, until sauce has been absorbed and tofu is nicely glazed, about 5 minutes.", "saute"],
    ["Stir in cilantro.", "saute"],
    ["Transfer tofu along with juices to a shallow plate.", "rest"], // ?
    // step 2
    ["In the same skillet, heat 2 tablespoons of oil over medium.", "saute"],
    ["Add onion and carrot, and season with salt and pepper.", "saute"],
    ["Cook, stirring occasionally, until softened, 3 minutes.", "saute"],
    ["Stir in remaining 1 tablespoon garlic and 1 teaspoon ginger until fragrant, 30 seconds.", "saute"],
    ["Add broccoli, season with salt and pepper, and cook, stirring occasionally, until broccoli is softened, about 3 minutes.", "saute"],
    ["Add rice, jalapeño and peas, and drizzle over 1 tablespoon of the oil.", "saute"],
    ["Season with salt and pepper, and cook, stirring occasionally, until well combined and rice is golden in spots, about 3 minutes.", "saute"],
    // step 3
    ["Push rice mixture to one side of the skillet.", "saute"],
    ["To the empty side, add the remaining 1 tablespoon oil and eggs, and allow them to set a little before stirring.", "saute"],
    ["Cook until scrambled, 1 to 2 minutes.", "saute"],
    ["Stir egg into rice mixture, then stir in half of the scallions and half of the glazed tofu and any juices on the plate.", "saute"],
    ["Season with salt and pepper.", "saute"],
    // step 4
    ["Divide the fried rice in bowls, and top each with some of the remaining glazed tofu.", "plate"],
    ["Garnish with the remaining scallions.", "plate"],
  ],
  // Stir-Fried Lettuce With Crispy Garlic and Fried Eggs
  "cooking.nytimes.com/recipes-1023052-stir-fried-lettuce-with-crispy-garlic-and-fried-eggs": [
    // step 1
    ["Using a sharp paring knife, run it around the core of the lettuce, then gently pull it out.", "slice"],
    ["Remove any discolored outer layers of the lettuce and discard.", "slice"], // ?
    ["Tear the lettuce into large chunks.", "chop"],
    ["Wash the leaves and allow them to drain after gently shaking in a colander.", "drain"],
    // step 2
    ["In a small bowl, combine the soy sauce, sesame oil, vegetarian stir-fry or oyster sauce, sugar and ¼ teaspoon salt.", "whisk"],
    ["Season with pepper.", "whisk"],
    // step 3
    ["Heat a large (12-inch) deep skillet on medium-high.", "fry"], // ?
    ["Add 1 to 2 tablespoons of olive oil to lightly coat the pan, then add the ginger and cook for 15 to 30 seconds, until fragrant.", "fry"],
    ["Add the lettuce and stir-fry for 2 minutes, until it starts to wilt.", "fry"],
    ["Pour the sauce over the lettuce and stir-fry for another 1 to 2 minutes.", "fry"],
    ["(Take care not to overcook, as you want your lettuce to retain some crunch.)", "skip"],
    ["Taste and season with salt, if needed.", "fry"],
    ["Place the lettuce (and all the pan juices) in a bowl and set aside.", "rest"], // ?
    ["Once your skillet is cool enough to handle, rinse it out and dry.", "skip"], // ?
    // step 4
    ["To the same skillet over medium-high heat, add the ¼ cup olive oil and sliced garlic.", "fry"],
    ["Stir constantly for 3 to 4 minutes until the garlic turns a pale golden brown.", "fry"],
    ["(Watch carefully!", "skip"],
    ["It burns quickly.)", "skip"],
    ["Remove the garlic from the oil with a slotted spoon and place on a paper towel to drain; it will continue to brown and crisp as it cools.", "drain"], // ?
    // step 5
    ["To the remaining oil in the skillet over medium-high heat, add the eggs and cook untouched until whites are set, 2 to 3 minutes.", "fry"],
    // step 6
    ["To serve, place a mound of rice in a bowl, top with lettuce, some pan juices, a fried egg, crispy garlic and a scatter of sesame seeds and scallions.", "plate"],
    ["Finish with a tiny drizzle of Maggi seasoning sauce, if using.", "plate"],
  ],
  // Turkey Chili
  "cooking.nytimes.com/recipes-1023225-turkey-chili": [
    // step 1
    ["In a large pot or Dutch oven, heat the oil over medium-high heat.", "saute"], // ?
    ["Add the onion and cook, stirring occasionally with a wooden spoon, until translucent and starting to brown at the edges, 5 to 7 minutes.", "saute"],
    // step 2
    ["Use a fork to fish the tomatoes out of the can and add them to the pot, leaving behind the juice for now.", "saute"],
    ["Season with salt and cook the tomatoes, breaking them up with the wooden spoon and stirring occasionally, until jammy and their liquid has reduced significantly, 5 to 7 minutes.", "saute"], // ?
    // step 3
    ["Stir in the chili powder and cook until fragrant, just a few seconds.", "saute"],
    ["Add the ground turkey, season with salt and stir to combine, breaking up the meat with the spoon.", "saute"],
    ["(Don’t worry about browning or cooking it through here, as it will do so when it simmers.)", "skip"],
    ["Stir in the reserved liquid from the tomato can.", "saute"], // ?
    // step 4
    ["Use the fork to fish out as many chipotle peppers from the can as you would like, starting with two or three, and add to the pot, breaking them up with the wooden spoon, along with all of the adobo sauce.", "simmer"], // ?
    ["The more peppers you use, the spicier your final chili will be; if you like spice, just add the entire can.", "skip"],
    ["(Store any peppers you don’t use in an airtight container in the refrigerator for up to a week and in the freezer for up to 2 months.)", "skip"],
    ["Fill the empty chipotle can with cold tap water, swish it around and add to the pot.", "simmer"],
    ["Stir to combine.", "simmer"],
    // step 5
    ["Bring the chili to a simmer over medium-high heat — you should see occasional small bubbles breaking the surface of the mixture — then cover the pot and reduce the heat to continue simmering over medium-low, stirring occasionally, until the liquid has reduced and the tomatoes have broken down, about 20 minutes.", "simmer"],
    ["The chili should look thick and shiny, but not too thick that you couldn’t ladle it into a bowl.", "skip"],
    ["(If it's too watery, then simmer with the lid off for another 5 minutes, stirring occasionally.)", "simmer"],
    ["Taste and add more salt if desired.", "simmer"], // ?
    ["Serve with cheese, sour cream and cilantro, if using.", "plate"],
  ],
  // Lomo Saltado (Tomato Beef Stir-Fry)
  "cooking.nytimes.com/recipes-1024484-lomo-saltado-tomato-beef-stir-fry": [
    // step 1
    ["Season steak with salt and pepper.", "season"],
    ["(If you have time, spread steak out on a plate, uncovered, and refrigerate for at least 30 minutes and up to 4 hours.)", "chill"], // ?
    ["Cook fries per package directions, season with salt and pepper and keep warm.", "bake"], // ?
    // step 2
    ["Heat a large skillet (preferably cast-iron) or wok over high, add 2 tablespoons oil and when it starts to smoke, sear the beef in three batches, until deeply caramelized, about 1 minute per side.", "sear"],
    ["Transfer seared steak to a large rimmed plate or sheet pan.", "rest"],
    // step 3
    ["Add 1 tablespoon oil to the hot skillet; add onion and cook, undisturbed, until golden around the edges, about 1 minute, then stir and sauté until just cooked through but still a bit crisp, 1 to 2 minutes.", "saute"], // ?
    ["Transfer to plate with steak.", "rest"],
    ["Add the remaining 1 tablespoon oil and cook the bell pepper the same way; transfer to the plate.", "saute"],
    // step 4
    ["Turn heat down to low and add tomatoes, garlic, soy sauce, lime juice and chile paste.", "saute"],
    ["Cook, stirring occasionally, until the tomatoes have softened, about 2 minutes.", "saute"],
    ["Return the steak, onion and pepper to the skillet, toss gently to combine and turn off heat.", "saute"],
    // step 5
    ["To serve, transfer the fries to a rimmed serving platter or individual plates.", "plate"],
    ["Top with the stir-fried beef and vegetables and spoon the sauce over.", "plate"],
    ["Top with cilantro and more black pepper, if desired.", "plate"],
    ["Serve with rice.", "plate"],
  ],
  // Cheesy Frittata
  "cooking.nytimes.com/recipes-1024573-cheesy-frittata": [
    // step 1
    ["In a medium bowl, whisk together eggs, salt and pepper.", "whisk"],
    ["Set aside.", "whisk"],
    // step 2
    ["Chop or tear your mix-ins so they are all bite-size.", "chop"],
    ["Shred, tear, crumble or chop the cheese into small pieces.", "chop"],
    ["Set a rack about 6 inches below the broiler and heat on high.", "broil"],
    // step 3
    ["Add the fat to a 9- to 10-inch well-seasoned cast-iron or broiler-safe nonstick skillet and heat over medium until shimmering, about 1 minute.", "saute"],
    ["Add any quick-cooking or frozen mix-ins first, lightly season with salt if needed, and stir frequently until wilted and tender, 2 to 7 minutes.", "saute"],
    ["Add any cooked mix-ins next, lightly season with salt if needed, and stir frequently until warmed through, 2 to 3 minutes.", "saute"],
    // step 4
    ["Reduce heat to medium-low and pour in the eggs.", "saute"],
    ["Stir to combine and cook.", "saute"],
    ["As the edges and sides set, use a spatula to scrape them into the middle, allowing the runny center to flow to the edges.", "saute"],
    ["Repeat this process until you have some large curds set within the mostly runny mass, 2 to 3 minutes.", "saute"],
    // step 5
    ["Reduce the heat to low and spread the mixture flat into an even layer, giving the pan a firm tap against the stovetop to evenly settle the mixture.", "saute"],
    ["Cook, undisturbed, until the bottom and sides feel set when you shake the pan, while the eggs on top are slightly runny, 2 to 4 minutes.", "saute"], // ?
    // step 6
    ["Remove from heat, dot with cheese and broil until puffed and browned, the top is set and a knife inserted into the center comes out clean, 1 to 3 minutes.", "broil"],
    ["Let rest for at least 5 minutes, then cut into wedges and serve.", "rest"], // ?
  ],
  // Chicken Quesadillas
  "cooking.nytimes.com/recipes-1025033-chicken-quesadillas": [
    // step 1
    ["Heat a large nonstick skillet over medium.", "saute"],
    ["Meanwhile, in a medium bowl, toss together the chicken, cheese and chili powder until combined.", "whisk"], // ?
    ["Sprinkle half the filling across half of each tortilla, then fold the tortillas over the filling to create a half moon.", "fold"],
    // step 2
    ["Add the folded tortillas to the skillet, making a circle.", "saute"],
    ["Cook, pressing down occasionally, until the cheese has melted and the tortillas are crisp and golden, 1 to 3 minutes per side.", "saute"],
    // step 3
    ["Transfer to plates, let sit for about 30 seconds, then cut into wedges and eat with desired toppings.", "plate"], // ?
  ],
  // Chicken Noodle Soup
  "tastesbetterfromscratch.com/chicken-noodle-soup": [
    // step 1
    ["Add butter, diced celery and carrots to a large stock pot over medium-high heat.", "saute"],
    ["Saute for 3 minutes.", "saute"],
    ["Add garlic and cook for another 30 seconds.", "saute"],
    // step 2
    ["Add chicken stock and season the broth with rosemary, thyme, crushed red pepper, and salt (definitely TASTE the broth before adding more salt), and pepper.", "boil"], // ?
    ["Taste and add a spoonful of “better than bullion” chicken or chicken bouillon cubes or granules as needed.", "boil"], // ?
    // step 3
    ["Bring broth to a boil.", "boil"],
    ["Add noodles (either uncooked homemade egg noodles, or dry store-bought pasta) and cook just until noodles are al dente.", "boil"],
    // step 4
    ["If using store-bought noodles, be cautious not to overcook them!", "skip"],
    ["Remove pot from heat as soon as they are just barely tender.", "boil"],
    ["The noodles will continue to cook once you remove the pot from the heat, and you don’t want them mushy.", "skip"],
    // step 5
    ["Add chicken meat from the rotisserie chicken.", "boil"], // ?
    ["Taste the broth again and add more seasonings, if needed.", "season"], // ?
    // step 6
    ["Store leftovers in an airtight container in the refrigerator for 4-5 days, depending on the freshness of the chicken you used.", "skip"],
  ],
};
