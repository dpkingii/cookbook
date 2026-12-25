"use client";

import { useEffect, useRef, useState } from "react";
import { timerName, type Timer } from "@/lib/player";

/**
 * Reads out each newly finished timer once, and stays quiet when one is dismissed. An open modal silences everything
 * behind it, so each modal holds its own copy, which leaves out what had already finished when it opened.
 */
export function TimesUp({ timers }: { timers: readonly Timer[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [known, setKnown] = useState<string[]>([]);
  const ids = timers.map((t) => t.id).join(" ");

  useEffect(() => {
    const dialog = root.current?.closest("dialog");
    if (!dialog) return;
    const opened = new MutationObserver(() => dialog.open && setKnown(ids.split(" ")));
    opened.observe(dialog, { attributeFilter: ["open"] });
    return () => opened.disconnect();
  }, [ids]);

  return (
    <div ref={root} role="log" aria-label="Finished timers" aria-live="assertive" aria-relevant="additions" className="sr-only">
      {timers
        .filter((t) => !known.includes(t.id))
        .map((t) => (
          <p key={t.id}>
            {"Time's up: "}
            {timerName(t)}
          </p>
        ))}
    </div>
  );
}
