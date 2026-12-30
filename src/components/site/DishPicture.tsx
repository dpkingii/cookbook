import type { Recipe } from "@/lib/recipe/types";
import { sceneAt, type Item } from "@/components/stage/contents";
import { dishTile } from "./dish-tile";
import { LazyScene } from "./LazyScene";

type Drawable = Pick<Recipe, "ingredients" | "steps">;

const isWater = ({ ingredient }: Item) => ingredient.token.shape === "liquid" && /\bwater\b/i.test(ingredient.name);

function dishScene(recipe: Drawable) {
  for (let i = recipe.steps.length - 1; i >= 0; i--) {
    const scene = sceneAt(recipe, i, null);
    if (scene.vessel !== "none" && !scene.items.every(isWater)) return scene;
  }
  return null;
}

/** A still drawing of the last step whose vessel shows food, or a plain tile when none does. */
export function DishPicture({ recipe }: { recipe: Drawable }) {
  const scene = dishScene(recipe);
  return (
    <span aria-hidden className={dishTile}>
      {scene && <LazyScene scene={scene} />}
    </span>
  );
}
