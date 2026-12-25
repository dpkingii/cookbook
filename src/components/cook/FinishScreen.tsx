"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth/client";
import type { Recipe } from "@/lib/recipe/types";
import { summary, type PlayerState } from "@/lib/player";
import { photoUrl, uploadPhoto } from "@/lib/photos/client";
import { lastWith, type PastCook } from "@/lib/sessions/past-cook";
import { FinishLogged } from "./FinishLogged";
import { FinishPhoto } from "./FinishPhoto";
import { FinishRating } from "./FinishRating";
import { FinishTechniques } from "./FinishTechniques";
import { FinishWeek } from "./FinishWeek";
import type { FinishDraft } from "./useFinishDraft";
import { useRecap } from "./useRecap";

type Screen = "photo" | "rate" | "logged" | "week" | "techniques";

export function FinishScreen({
  recipe,
  state,
  past,
  draft,
  flush,
  sessionId,
  confirmFinish,
  onFinish,
  onBackToSteps,
}: {
  recipe: Recipe;
  state: PlayerState;
  past: PastCook[];
  draft: FinishDraft;
  flush: () => Promise<boolean>;
  sessionId: () => string;
  /** Calls back once it is fine to stop the timers, which may take a question first. */
  confirmFinish: (finish: () => void) => void;
  onFinish: (result: { rating?: number; note?: string }) => void;
  onBackToSteps: () => void;
}) {
  const finished = state.phase === "finished";
  const [screen, setScreen] = useState<Screen>(finished ? "logged" : "photo");
  const { photo, takePhoto } = draft;
  const [photoStatus, setPhotoStatus] = useState<"saving" | "saved" | "failed">("saving");
  const recap = useRecap({ enabled: finished, flush, sessionId });
  const { data: auth, isPending } = authClient.useSession();
  const guest = !isPending && (!auth || auth.user.isAnonymous === true);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    root.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  }, [screen]);

  /** The session has to exist on the server before a photo can be attached to it. */
  const sendPhoto = useCallback(
    async (blob: Blob) => {
      setPhotoStatus("saving");
      const saved = (await flush()) && (await uploadPhoto(sessionId(), blob)) !== null;
      setPhotoStatus(saved ? "saved" : "failed");
    },
    [flush, sessionId],
  );

  const lastPhoto = lastWith(
    past.filter((c) => c.id !== sessionId()),
    "photoVersion",
  );

  const local = summary(state, recipe);
  const ready = recap.status === "ready" ? recap.recap : null;
  const counted = ready?.session.plausible ?? local.plausible;

  const path: Screen[] = ["logged"];
  if (counted && ready) path.push("week");
  if (counted && ready && ready.techniques.items.length > 0) path.push("techniques");
  const step = (by: number) => setScreen(path[Math.max(0, path.indexOf(screen) + by)]);
  const last = (s: Screen) => path.at(-1) === s;

  const save = (result: { rating?: number; note?: string }) =>
    confirmFinish(() => {
      onFinish(result);
      if (photo) void sendPhoto(photo.blob);
      setScreen("logged");
    });

  return (
    <div ref={root} className="flex flex-1 flex-col">
      {screen === "photo" && (
        <FinishPhoto
          title={recipe.title}
          preview={photo?.url ?? null}
          before={lastPhoto ? { url: photoUrl(lastPhoto.id, lastPhoto.photoVersion), when: lastPhoto.when } : null}
          onPhoto={takePhoto}
          onNext={() => setScreen("rate")}
          onBack={onBackToSteps}
        />
      )}
      {screen === "rate" && <FinishRating draft={draft} onSave={save} onSkip={() => save({})} onBack={() => setScreen("photo")} />}
      {screen === "logged" && (
        <FinishLogged
          local={{ title: recipe.title, seconds: local.durationSeconds, plausible: local.plausible, techniques: local.techniques }}
          recap={recap}
          photo={photo && { url: photo.url, status: photoStatus, onRetry: () => void sendPhoto(photo.blob) }}
          guest={guest}
          last={last("logged")}
          onNext={() => step(1)}
        />
      )}
      {screen === "week" && ready && <FinishWeek streak={ready.streak} last={last("week")} onNext={() => step(1)} onBack={() => step(-1)} />}
      {screen === "techniques" && ready && (
        <FinishTechniques techniques={ready.techniques} last={last("techniques")} onNext={() => step(1)} onBack={() => step(-1)} />
      )}
    </div>
  );
}
