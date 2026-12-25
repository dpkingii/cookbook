"use client";

import type { Scene } from "../contents";
import { SheetTray } from "./OvenFood";

/** A sheet pan on the counter, being filled or tossed before it goes in the oven. */
export function Tray({ scene }: { scene: Scene }) {
  return (
    <g transform="translate(200 236) scale(1.75)">
      <SheetTray items={scene.items} char={0} sizzle={false} />
    </g>
  );
}
