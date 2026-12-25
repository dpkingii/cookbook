import { AppShell } from "@/components/site/AppShell";
import { block, CardsSkeleton } from "@/components/site/PageSkeleton";

/** Every block has the size and place of what Home puts there, so nothing moves when it arrives. */
export default function Loading() {
  return (
    <AppShell>
      <div aria-busy="true">
        <p className="sr-only" role="status">
          Loading recipes
        </p>
        <div className={`h-[35px] w-72 lg:h-[45px] lg:w-96 ${block}`} />
        <div className="mt-5 grid gap-2.5 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-3">
          <div className={`h-[52px] ${block}`} />
          <div className={`h-[52px] lg:w-[206px] ${block}`} />
        </div>
        <div className="mb-2 mt-6 flex min-h-11 items-center lg:mt-10">
          <div className={`h-7 w-28 ${block}`} />
        </div>
        <CardsSkeleton />
      </div>
    </AppShell>
  );
}
