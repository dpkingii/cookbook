import { titleOf, type Recipe } from "@/lib/recipe/types";
import { hasUnfinishedStayTimer, type PlayerState } from "@/lib/player";
import { buttonGhost, buttonPrimary } from "@/components/ui/styles";

export function StepBar({
  recipe,
  state,
  onNext,
  onBack,
}: {
  recipe: Recipe;
  state: PlayerState;
  onNext: () => void;
  onBack: () => void;
}) {
  const i = state.currentStep;
  const waiting = hasUnfinishedStayTimer(state);
  const following = recipe.steps[i + 1];

  return (
    <div className="flex gap-2.5">
      <button type="button" onClick={onBack} disabled={i === 0 || state.paused} className={`${buttonGhost} min-w-23 shrink-0`}>
        Back
      </button>
      <button
        type="button"
        onClick={onNext}
        disabled={state.paused}
        className={`${waiting ? buttonGhost : buttonPrimary} min-h-[60px] min-w-0 flex-1 flex-col`}
      >
        {waiting ? "Skip ahead anyway" : following ? "Next step" : "Done cooking"}
        {following && (
          <>
            {" "}
            <span className="w-full truncate text-center text-sm font-medium leading-tight">{titleOf(following)}</span>
          </>
        )}
      </button>
    </div>
  );
}
