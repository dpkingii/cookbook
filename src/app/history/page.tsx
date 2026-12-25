import Link from "next/link";
import { formatDuration } from "@/components/cook/format";
import { RATINGS } from "@/components/cook/ratings";
import { AppShell } from "@/components/site/AppShell";
import { BackLink } from "@/components/site/BackLink";
import { ring } from "@/components/site/focus";
import { TechniqueChips } from "@/components/stats/Chips";
import { EmptyState } from "@/components/stats/EmptyState";
import { GuestNote } from "@/components/stats/GuestNote";
import { formatDate, formatTime } from "@/components/stats/format";
import { buttonGhost, heading, pageTitle } from "@/components/ui/styles";
import { getViewer } from "@/lib/auth/viewer";
import { photoUrl } from "@/lib/photos/client";
import { viewerTimeZone } from "@/lib/stats/viewer-time-zone";
import { listSessionGroups, type SessionEntry } from "@/lib/sessions/queries";

export const metadata = { title: "History" };

function Section({ id, title, count, children }: { id: string; title: string; count: number; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className={`${heading} mb-1`}>
        {title} · {count}
      </h2>
      <ul>{children}</ul>
    </section>
  );
}

function Finished({ entry, tz }: { entry: SessionEntry; tz: string }) {
  const when = entry.startedAt;
  return (
    <li className="flex items-start gap-4 border-b border-[var(--rule)] pb-4 pt-2">
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-semibold leading-snug">
          <Link href={`/history/${entry.id}`} className={`inline-flex min-h-11 items-center hover:underline hover:decoration-[var(--rule)] hover:underline-offset-4 ${ring}`}>
            {entry.recipe.title}
          </Link>
        </h3>
        <p className="text-sm text-[var(--mute)]">
          <time dateTime={when.toISOString()}>
            {formatDate(when, tz)}, {formatTime(when, tz)}
          </time>
          {" · "}
          {formatDuration(entry.durationSeconds ?? 0)}
        </p>
        <p className="mt-1 text-base">{entry.rating ? `${RATINGS[entry.rating - 1]} (${entry.rating} of 5)` : "Not rated"}</p>
        {!entry.plausible && (
          <p className="mt-2 text-sm text-[var(--mute)]">
            Walkthrough: faster than the timers allow, so it does not count towards your skills.
          </p>
        )}
        <div className="mt-2">
          <TechniqueChips techniques={entry.techniques} />
        </div>
        {entry.note && <p className="mt-3 border-l-2 border-[var(--rule)] pl-3 text-base">{entry.note}</p>}
      </div>
      {entry.photoVersion !== null && (
        <Link href={`/history/${entry.id}`} tabIndex={-1} aria-hidden className="mt-2 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by our own route */}
          <img
            src={photoUrl(entry.id, entry.photoVersion)}
            alt=""
            loading="lazy"
            className="size-20 rounded-[12px] object-cover sm:h-24 sm:w-32"
          />
        </Link>
      )}
    </li>
  );
}

function Unfinished({ entry, live, tz }: { entry: SessionEntry; live: boolean; tz: string }) {
  const resume = live && entry.recipeId;
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[var(--rule)] py-3 sm:flex-nowrap">
      <div className="min-w-0">
        <p className="text-base font-semibold leading-snug">{entry.recipe.title}</p>
        <p className="text-sm text-[var(--mute)]">
          Started {formatDate(entry.startedAt, tz)}, {formatTime(entry.startedAt, tz)}
        </p>
      </div>
      <Link href={resume ? `/cook/${entry.recipeId}` : `/history/${entry.id}`} className={`${buttonGhost} shrink-0`}>
        {resume ? "Back to cooking" : "See what you did"}
      </Link>
    </li>
  );
}

export default async function HistoryPage() {
  const viewer = await getViewer();
  const tz = await viewerTimeZone();
  const { total, finished, inProgress, abandoned } = viewer
    ? await listSessionGroups(viewer.id)
    : { total: 0, finished: [], inProgress: [], abandoned: [] };

  return (
    <AppShell reading>
      <BackLink />
      <p className="label mt-2">History</p>
      <h1 className={`${pageTitle} mt-1`}>What you have cooked</h1>
      {viewer?.isGuest && total > 0 && <GuestNote />}

      {total === 0 && (
        <EmptyState title="Nothing cooked yet">
          Finish a recipe and it shows up here, with how long each step took and what you wrote down.
        </EmptyState>
      )}

      {inProgress.length > 0 && (
        <Section id="progress" title="In progress" count={inProgress.length}>
          {inProgress.map((e) => (
            <Unfinished key={e.id} entry={e} live tz={tz} />
          ))}
        </Section>
      )}
      {finished.length > 0 && (
        <Section id="finished" title="Finished" count={finished.length}>
          {finished.map((e) => (
            <Finished key={e.id} entry={e} tz={tz} />
          ))}
        </Section>
      )}
      {abandoned.length > 0 && (
        <Section id="abandoned" title="Left unfinished" count={abandoned.length}>
          {abandoned.map((e) => (
            <Unfinished key={e.id} entry={e} live={false} tz={tz} />
          ))}
        </Section>
      )}
    </AppShell>
  );
}
