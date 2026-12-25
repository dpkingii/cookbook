"use client";

import Link from "next/link";
import type { Recap } from "@/lib/stats/recap";
import { figure, inlineLink, listRow, pageTitle } from "@/components/ui/styles";
import { Footer } from "./Footer";
import { NextOrDone } from "./NextOrDone";
import { formatMinutes, ordinal } from "./format";
import type { RecapState } from "./useRecap";
import { useCountUp } from "./useCountUp";

export interface LocalSummary {
  title: string;
  seconds: number;
  plausible: boolean;
  techniques: string[];
}

const amountOf = (seconds: number) =>
  seconds < 60 ? { value: seconds, unit: seconds === 1 ? "second" : "seconds" } : { value: Math.round(seconds / 60), unit: Math.round(seconds / 60) === 1 ? "minute" : "minutes" };

function Total({ label, before, after, accent }: { label: string; before: number; after: number; accent?: boolean }) {
  const shown = useCountUp(before, after);
  const delta = after - before;
  return (
    <div className={listRow}>
      <span className="flex-1 text-base">{label}</span>
      {delta > 0 && (
        <span className={`tabular-nums ${accent ? "tag" : "text-sm text-[var(--mute)]"}`}>+{formatMinutes(delta)}</span>
      )}
      <span className="min-w-16 text-right text-base font-semibold tabular-nums">{formatMinutes(shown)}</span>
    </div>
  );
}

function Rows({ recap }: { recap: Recap }) {
  return (
    <div className="mt-6">
      <Total label="Today" before={recap.today.before} after={recap.today.after} accent />
      <Total label="This week" before={recap.week.before} after={recap.week.after} />
      <div className={listRow + " border-b"}>
        <span className="text-base">Session</span>
        <span className="text-base tabular-nums">
          {ordinal(recap.nth.today!)} today · {ordinal(recap.nth.week!)} this week
        </span>
      </div>
    </div>
  );
}

export interface LoggedPhoto {
  url: string;
  status: "saving" | "saved" | "failed";
  onRetry: () => void;
}

function Photo({ photo, title }: { photo: LoggedPhoto; title: string }) {
  return (
    <figure className="w-40 shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element -- a local preview of the photo just taken */}
      <img src={photo.url} alt={`Your ${title}`} className="aspect-[4/3] w-full rounded-[16px] object-cover" />
      <figcaption role="status" className="label mt-2">
        {photo.status === "saving" && "Saving your photo…"}
        {photo.status === "saved" && "Photo saved"}
        {photo.status === "failed" && (
          <>
            Photo not saved yet.{" "}
            <button type="button" onClick={photo.onRetry} className={inlineLink}>
              Try again
            </button>
          </>
        )}
      </figcaption>
    </figure>
  );
}

export function FinishLogged({
  local,
  recap,
  photo,
  guest,
  last,
  onNext,
}: {
  local: LocalSummary;
  recap: RecapState;
  photo: LoggedPhoto | null;
  guest: boolean;
  last: boolean;
  onNext: () => void;
}) {
  const ready = recap.status === "ready" ? recap.recap : null;
  const seconds = ready?.session.seconds ?? local.seconds;
  const plausible = ready?.session.plausible ?? local.plausible;
  const { value, unit } = amountOf(seconds);

  return (
    <>
      <div className="mx-auto w-full max-w-xl flex-1 px-5 pb-8 pt-5">
        <p className="label">Session logged</p>
        <h1 tabIndex={-1} className={`${pageTitle} mt-1 outline-none`}>
          {local.title}
        </h1>
        <div className="mt-5 flex items-center gap-5">
          {photo && <Photo photo={photo} title={local.title} />}
          <p>
            <span className={figure}>{value}</span> <span className="text-base text-[var(--mute)]">{unit}</span>
          </p>
        </div>

        {!plausible && (
          <p className="mt-6 text-base">
            That was faster than the timers allow, so this one reads as a walkthrough. It is not counted in your totals.
          </p>
        )}
        {ready && plausible && <Rows recap={ready} />}
        {recap.status === "loading" && (
          <p role="status" className="mt-6 border-t border-[var(--rule)] pt-3 text-base text-[var(--mute)]">
            Adding it up…
          </p>
        )}
        {recap.status === "offline" && (
          <div role="status" className="mt-6 border-t border-[var(--rule)] pt-3">
            {local.plausible && local.techniques.length > 0 && (
              <div>
                <p className="text-base font-semibold">Practised</p>
                <p className="mt-1 text-base capitalize">{local.techniques.join(", ")}</p>
              </div>
            )}
            <p className="mt-2 text-base text-[var(--mute)]">
              The rest of your recap, your totals and week, will appear once you are back online.
            </p>
          </div>
        )}
        {guest && (
          <p className="mt-6 border-t border-[var(--rule)] pt-3 text-base text-[var(--mute)]">
            You are cooking as a guest.{" "}
            <Link href="/signup" className={inlineLink}>
              Sign up
            </Link>{" "}
            to keep your history and skills.
          </p>
        )}
      </div>

      <Footer>
        <NextOrDone last={last || recap.status === "offline"} onNext={onNext} disabled={recap.status === "loading"} />
      </Footer>
    </>
  );
}
