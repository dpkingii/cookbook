"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useMemo, useState } from "react";
import type { Recipe } from "@/lib/recipe/types";
import { COUNTER, sceneAt, type Scene, type Vessel } from "./contents";
import { StageContext, usePrefersStill } from "./context";
import { clamp01 } from "./palette";
import { Backdrop, H, W } from "./Backdrop";
import { Board } from "./stations/Board";
import { Bowl } from "./stations/Bowl";
import { Cooker } from "./stations/Cooker";
import { Fallback } from "./stations/Fallback";
import { Microwave } from "./stations/Microwave";
import { Oven } from "./stations/Oven";
import { Pan } from "./stations/Pan";
import { Plate } from "./stations/Plate";
import { Pot } from "./stations/Pot";
import { Tray } from "./stations/Tray";

export interface StageProps {
  recipe: Recipe;
  stepIndex: number;
  /** Fraction of this step's timer elapsed, 0–1. null when there is no timer or it has not started. */
  progress: number | null;
  className?: string;
  /** No white ground or counter line, and the drawing fits inside the box it is given. */
  bare?: boolean;
  /** Draw the step without any motion. */
  still?: boolean;
}

const isOven = ({ vessel, step }: Scene) =>
  vessel === "oven" || (vessel === "none" && /\b(oven|broiler|preheat)\b/i.test(step.text));

function SceneFor({ scene }: { scene: Scene }) {
  if (isOven(scene)) return <Oven scene={scene} />;
  switch (scene.vessel) {
    case "board":
      return <Board scene={scene} />;
    case "bowl":
      return <Bowl scene={scene} />;
    case "pan":
      return <Pan scene={scene} />;
    case "pot":
      return <Pot scene={scene} />;
    case "cooker":
      return <Cooker scene={scene} />;
    case "microwave":
      return <Microwave scene={scene} />;
    case "tray":
      return <Tray scene={scene} />;
    case "plate":
      return <Plate scene={scene} />;
    default:
      return <Fallback scene={scene} />;
  }
}

const slide = {
  enter: ({ dir, still }: { dir: number; still: boolean }) => ({ x: still ? 0 : dir * W * 0.35, opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { duration: 0.32, ease: [0.2, 0.7, 0.2, 1] as const } },
  exit: ({ dir, still }: { dir: number; still: boolean }) => ({
    x: still ? 0 : -dir * W * 0.2,
    opacity: 0,
    transition: { duration: 0.16, ease: "easeIn" as const },
  }),
};

/** How much each station is enlarged around the counter so the action fills the frame. */
const ZOOM: Partial<Record<Vessel, number>> = { board: 1.2, pan: 1.14, pot: 1.12, bowl: 1.1, plate: 1.14, cooker: 1.08, microwave: 1.04 };
const NO_ANIMATION = "[&_*]:![animation:none]";
const APPLIANCE_NAME: Partial<Record<Vessel, string>> = { cooker: " in the rice cooker", microwave: " in the microwave" };
const ZOOM_AT = { x: W / 2, y: 200 };

function Zoomed({ scene }: { scene: Scene }) {
  return (
    <g
      transform={`translate(${ZOOM_AT.x} ${ZOOM_AT.y}) scale(${ZOOM[scene.vessel] ?? 1}) translate(${-ZOOM_AT.x} ${-ZOOM_AT.y})`}
    >
      <SceneFor scene={scene} />
    </g>
  );
}

function label(scene: Scene): string {
  const heat = scene.heat ? ` over ${scene.heat} heat` : (APPLIANCE_NAME[scene.vessel] ?? "");
  const what = scene.uses.map((u) => u.name).join(", ");
  return `${scene.technique}${heat}${what ? `: ${what}` : ""}`;
}

const useUid = () => `st${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

/** One scene that is already worked out, bare and still, so a page of dishes need not send whole recipes. */
export function StillScene({ scene }: { scene: Scene }) {
  const uid = useUid();
  const env = useMemo(() => ({ uid, still: true }), [uid]);
  return (
    <StageContext.Provider value={env}>
      <svg viewBox={`0 0 ${W} ${H}`} className={`block size-full overflow-visible ${NO_ANIMATION}`}>
        <Zoomed scene={scene} />
      </svg>
    </StageContext.Provider>
  );
}

export function Stage({ recipe, stepIndex, progress, className, bare = false, still: asStill = false }: StageProps) {
  const prefersStill = usePrefersStill();
  const still = asStill || prefersStill;
  const uid = useUid();
  const p = progress == null || Number.isNaN(progress) ? null : clamp01(progress);
  const scene = useMemo(
    () => (recipe.steps.length ? sceneAt(recipe, stepIndex, p) : null),
    [recipe, stepIndex, p],
  );
  const env = useMemo(() => ({ uid, still }), [uid, still]);

  const vessel = scene?.vessel ?? "board";
  const [shown, setShown] = useState<Vessel>(vessel);
  const [dir, setDir] = useState(1);
  if (shown !== vessel) {
    setDir(COUNTER.indexOf(vessel) >= COUNTER.indexOf(shown) ? 1 : -1);
    setShown(vessel);
  }

  return (
    <StageContext.Provider value={env}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={`${asStill ? `${NO_ANIMATION} ` : ""}${className ?? ""}`}
        // The oven stands on the bottom edge, so in a tall box it has to touch it.
        preserveAspectRatio={bare && scene && isOven(scene) ? "xMidYMax meet" : undefined}
        style={
          bare
            ? { display: "block", width: "100%", height: "100%", overflow: "visible" }
            : {
                display: "block",
                width: "100%",
                height: "auto",
                overflow: "hidden",
                /** A Stage scrolled out of view repaints every frame it animates; skip it until it comes back. */
                contentVisibility: "auto",
                aspectRatio: `${W} / ${H}`,
              }
        }
        role="img"
        aria-label={scene ? label(scene) : "Empty stage"}
      >
        {!bare && <Backdrop />}
        <AnimatePresence initial={false} mode="wait" custom={{ dir, still }}>
          {scene && (
          <motion.g
            key={scene.vessel}
            custom={{ dir, still }}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
          >
            <Zoomed scene={scene} />
          </motion.g>
          )}
        </AnimatePresence>
      </svg>
    </StageContext.Provider>
  );
}
