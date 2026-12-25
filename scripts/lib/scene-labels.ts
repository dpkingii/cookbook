import type { Vessel } from "../../src/lib/recipe/types";

/**
 * What the picture should show, written from the recipe text before any importer was run on it. Each row judges the
 * step holding the anchor text: the vessels that would be right, what must be in it and what must not.
 */
export type SceneLabel = [anchor: string, vessels: Vessel[], has: string[], not: string[]];

const NYT = "cooking.nytimes.com/recipes-";
const LAU = "madewithlau.com/recipes-";

export const SCENE_LABELS: Record<string, SceneLabel[]> = {
  [`${NYT}1015178-marcella-hazans-tomato-sauce`]: [
    ["Combine the tomatoes", ["pot"], ["tomatoes", "butter", "onion"], []],
    ["Place over medium heat", ["pot"], ["tomatoes", "butter", "onion"], []],
    ["Discard the onion", ["plate", "pot", "bowl"], ["tomatoes", "butter"], ["onion"]],
  ],
  [`${NYT}1020765-sheet-pan-salmon-and-broccoli-with-sesame-and-ginger`]: [
    ["In a small bowl, whisk", ["bowl"], ["toasted-sesame-oil", "soy-sauce-or-tamari", "honey"], ["broccoli", "skin-on-salmon-fillets"]],
    ["Place the broccoli florets", ["oven", "tray"], ["broccoli", "scallions"], ["skin-on-salmon-fillets", "honey"]],
    ["place the salmon fillets on a plate", ["plate", "board"], ["skin-on-salmon-fillets"], ["broccoli"]],
    ["Toss the broccoli and scallions", ["tray", "oven"], ["broccoli", "scallions", "skin-on-salmon-fillets"], []],
    ["Return the pan to the oven", ["oven"], ["broccoli", "scallions", "skin-on-salmon-fillets"], []],
    ["Squeeze the lime", ["plate", "tray"], ["broccoli", "skin-on-salmon-fillets", "lime"], []],
  ],
  [`${NYT}1022870-tofu-and-broccoli-fried-rice`]: [
    ["heat 1 tablespoon of oil over medium", ["pan"], ["firm-tofu", "low-sodium-soy-sauce"], ["broccoli", "large-eggs"]],
    ["In the same skillet", ["pan"], ["finely-chopped-yellow-onion", "large-carrot"], ["firm-tofu", "large-eggs"]],
    ["Push rice mixture", ["pan"], ["cooked-and-cooled-long-grain-white-rice", "large-eggs", "broccoli"], []],
    ["Divide the fried rice", ["plate"], ["cooked-and-cooled-long-grain-white-rice", "firm-tofu", "large-eggs"], []],
  ],
  [`${NYT}1023052-stir-fried-lettuce-with-crispy-garlic-and-fried-eggs`]: [
    ["Using a sharp paring knife", ["board"], ["iceberg-lettuce"], []],
    ["In a small bowl, combine", ["bowl"], ["soy-sauce", "sesame-oil"], ["iceberg-lettuce"]],
    ["Add the lettuce and stir-fry", ["pan"], ["iceberg-lettuce", "ginger"], ["eggs", "garlic-cloves"]],
    ["To the same skillet", ["pan"], ["garlic-cloves"], ["iceberg-lettuce", "eggs"]],
    ["To the remaining oil", ["pan"], ["eggs"], ["iceberg-lettuce", "garlic-cloves"]],
    ["To serve, place a mound", ["plate", "bowl"], ["steamed-rice", "iceberg-lettuce", "eggs", "garlic-cloves"], []],
  ],
  [`${NYT}1023225-turkey-chili`]: [
    ["In a large pot or Dutch oven", ["pot"], ["olive-oil", "large-white-onion"], ["ground-turkey"]],
    ["fish the tomatoes out", ["pot"], ["large-white-onion", "whole-peeled-tomatoes"], ["ground-turkey"]],
    ["Stir in the chili powder", ["pot"], ["large-white-onion", "whole-peeled-tomatoes", "ground-turkey", "chili-powder"], []],
    ["fish out as many chipotle", ["pot"], ["whole-peeled-tomatoes", "ground-turkey", "chipotle-peppers-in-adobo-sauce"], ["shredded-extra-sharp-cheddar"]],
    ["Bring the chili to a simmer", ["pot"], ["whole-peeled-tomatoes", "ground-turkey", "chipotle-peppers-in-adobo-sauce"], []],
  ],
  [`${NYT}1024484-lomo-saltado-tomato-beef-stir-fry`]: [
    ["sear the beef", ["pan"], ["skirt-or-flank-steak-or-beef-tenderloin"], ["frozen-french-fries", "medium-red-onion"]],
    ["add onion and cook", ["pan"], ["medium-red-onion"], ["frozen-french-fries", "roma-tomatoes"]],
    ["Turn heat down to low", ["pan"], ["roma-tomatoes", "large-garlic-cloves", "skirt-or-flank-steak-or-beef-tenderloin", "medium-red-onion", "red"], ["frozen-french-fries"]],
    ["To serve, transfer the fries", ["plate"], ["frozen-french-fries", "skirt-or-flank-steak-or-beef-tenderloin"], []],
  ],
  [`${NYT}1024573-cheesy-frittata`]: [
    ["whisk together eggs", ["bowl"], ["large-eggs"], ["any-cheese"]],
    ["Chop or tear your mix-ins", ["board"], ["up-to-2-cups-frozen", "any-cheese"], ["large-eggs"]],
    ["Add the fat to a", ["pan"], ["any-fat", "up-to-2-cups-frozen"], ["large-eggs", "any-cheese"]],
    ["pour in the eggs", ["pan"], ["large-eggs", "up-to-2-cups-frozen"], ["any-cheese"]],
    ["spread the mixture flat", ["pan"], ["large-eggs", "up-to-2-cups-frozen"], ["any-cheese"]],
    ["dot with cheese and broil", ["oven"], ["large-eggs", "any-cheese", "up-to-2-cups-frozen"], []],
  ],
  [`${NYT}1025033-chicken-quesadillas`]: [
    ["toss together the chicken", ["bowl"], ["cup-4-ounces-cooked", "cup-4-ounces-shredded-cheddar", "chili-powder"], ["any-combination-of-hot-sauce"]],
    ["Add the folded tortillas", ["pan"], ["flour-tortillas"], ["any-combination-of-hot-sauce"]],
    ["Transfer to plates", ["plate", "board"], ["flour-tortillas"], []],
  ],
  "tastesbetterfromscratch.com/chicken-noodle-soup": [
    ["Add butter, diced celery", ["pot"], ["butter", "ribs-celery", "large-carrots", "garlic"], ["chicken-stock"]],
    ["Add chicken stock", ["pot"], ["chicken-stock", "ribs-celery", "large-carrots"], ["rotisserie-chicken", "batch-homemade-egg-noodles"]],
    ["Bring broth to a boil", ["pot"], ["chicken-stock", "ribs-celery", "large-carrots", "batch-homemade-egg-noodles"], ["rotisserie-chicken"]],
    ["Add chicken meat", ["pot"], ["chicken-stock", "ribs-celery", "large-carrots", "batch-homemade-egg-noodles", "rotisserie-chicken"], []],
  ],
  [`${LAU}char-siu-chinese-bbq-pork`]: [
    ["Cut the pork shoulder", ["board"], ["pork-shoulder"], ["honey"]],
    ["To a bowl, we'll add", ["bowl"], ["brown-sugar", "hoisin-sauce"], ["pork-shoulder"]],
    ["Place the meat into a zip-top bag", ["bowl"], ["pork-shoulder", "hoisin-sauce"], ["honey"]],
    ["Cook for 15 minutes and baste", ["oven"], ["pork-shoulder"], []],
  ],
  [`${LAU}chinese-seared-salmon`]: [
    ["Cut the salmon", ["board"], ["salmon"], ["corn-oil"]],
    ["Spread cornstarch on a flat plate", ["plate", "bowl"], ["salmon", "cornstarch"], ["corn-oil"]],
    ["Heat a pan on high heat", ["pan"], ["salmon", "corn-oil"], []],
  ],
  [`${LAU}potstickers`]: [
    ["mince the chicken into small bits", ["board"], ["chicken"], ["pack-potsticker-wrappers"]],
    ["Mix ginger, vegetables", ["bowl"], ["chicken", "celery", "cabbage", "ginger", "sesame-oil"], ["pack-potsticker-wrappers"]],
    ["Place the wrapper in your", ["board", "bowl", "tray", "plate"], ["pack-potsticker-wrappers", "chicken"], ["chili-oil"]],
    ["place potstickers in the pan", ["pan"], ["pack-potsticker-wrappers", "oil"], ["chili-oil"]],
    ["mix vinegar, chili oil", ["bowl"], ["white-vinegar", "chili-oil"], ["pack-potsticker-wrappers", "chicken"]],
  ],
  [`${LAU}steamed-egg`]: [
    ["we chop our scallions", ["board"], ["scallions"], ["egg"]],
    ["Set the stove to high heat", ["pot"], [], ["egg", "scallions"]],
    ["Crack the eggs into a bowl", ["bowl"], ["egg", "salt"], ["scallions"]],
    ["Pour a quarter of the warm water", ["bowl"], ["egg", "warm-water"], ["scallions"]],
    ["lower the heat to a simmer", ["pot"], ["egg"], ["scallions"]],
  ],
  [`${LAU}stir-fried-green-beans`]: [
    ["dump the green beans in", ["pot"], ["green-beans"], ["garlic", "red-bell-pepper"]],
    ["Cook the garlic slices", ["pan"], ["garlic", "dried-red-chili"], ["cornstarch"]],
    ["Add the blanched green beans", ["pan"], ["garlic", "green-beans"], ["cornstarch"]],
    ["Add the chopped vegetables", ["pan"], ["garlic", "green-beans", "red-bell-pepper"], []],
    ["Re-stir and add the cornstarch", ["pan"], ["green-beans", "red-bell-pepper", "cornstarch"], []],
    ["transfer the green beans to a plate", ["plate"], ["green-beans", "red-bell-pepper"], []],
  ],
};
