import { AppShell } from "./AppShell";
import { dishTile } from "./DishPicture";
import { cardGrid } from "./RecipeList";

export const block = "rounded-[12px] bg-[var(--wash)] motion-safe:animate-pulse";

/** Recipe cards before they load, as tall as cards with a one-line name. */
export function CardsSkeleton() {
  return (
    <div className={cardGrid}>
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i}>
          <div className={`${dishTile} motion-safe:animate-pulse`} />
          <div className={`mt-2.5 h-[22px] w-2/3 ${block}`} />
          <div className={`mt-0.5 h-5 w-1/3 ${block}`} />
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton({ label, rows = 6, cards = false }: { label: string; rows?: number; cards?: boolean }) {
  return (
    <AppShell>
      <div aria-busy="true">
        <p className="sr-only" role="status">
          {label}
        </p>
        <div className={`h-3 w-20 ${block}`} />
        <div className={`mt-4 h-10 w-3/4 max-w-sm ${block}`} />
        {cards ? (
          <div className="mt-10">
            <CardsSkeleton />
          </div>
        ) : (
          <div className="mt-10 border-b border-[var(--rule)]">
            {Array.from({ length: rows }, (_, i) => (
              <div key={i} className="border-t border-[var(--rule)] py-4">
                <div className={`h-5 w-2/3 ${block}`} />
                <div className={`mt-2 h-3 w-1/2 ${block}`} />
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
