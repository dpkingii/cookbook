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

/** The top of the page has the size and place of its back link, small label and title, so they don't move when it arrives. */
export function PageSkeleton({
  label,
  rows = 6,
  cards = false,
  back = true,
  reading = false,
}: {
  label: string;
  rows?: number;
  /** A grid of recipes, on a page with no small label over its title. */
  cards?: boolean;
  back?: boolean;
  reading?: boolean;
}) {
  return (
    <AppShell reading={reading}>
      <div aria-busy="true">
        <p className="sr-only" role="status">
          {label}
        </p>
        {back && (
          <div className="flex min-h-11 items-center">
            <div className={`h-4 w-20 ${block}`} />
          </div>
        )}
        {!cards && <div className={`h-5 w-16 ${back ? "mt-2" : ""} ${block}`} />}
        <div className={`h-[35px] w-3/4 max-w-sm lg:h-[45px] ${cards ? "my-[13px] lg:my-2" : "mt-1"} ${block}`} />
        {cards ? (
          <div className="mt-[58px]">
            <CardsSkeleton />
          </div>
        ) : (
          <div className="mt-6">
            {Array.from({ length: rows }, (_, i) => (
              <div key={i} className="border-b border-[var(--rule)] py-4">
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
