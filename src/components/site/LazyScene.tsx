"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { Scene } from "@/components/stage/contents";

const StillScene = dynamic(() => import("@/components/stage/Stage").then((m) => m.StillScene), { ssr: false });

/** Fills its box with the drawing once the box is about to scroll into view. */
export function LazyScene({ scene }: { scene: Scene }) {
  const box = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={box} className="block size-full">
      {near && <StillScene scene={scene} />}
    </span>
  );
}
