import type { Prisma, SessionEvent } from "@prisma/client";
import type { PlayerEvent } from "@/lib/player";

export function toRow(sessionId: string, event: PlayerEvent, seq: number): Prisma.SessionEventCreateManyInput {
  const { id, type, at, ...rest } = event;
  const { stepIndex, ...payload } = rest as typeof rest & { stepIndex?: number | null };
  return {
    id,
    sessionId,
    type,
    stepIndex: stepIndex ?? null,
    at: new Date(at),
    seq,
    payload: Object.keys(payload).length > 0 ? (payload as Prisma.InputJsonObject) : undefined,
  };
}

export function fromRow(row: Pick<SessionEvent, "id" | "type" | "stepIndex" | "at" | "payload">): PlayerEvent {
  return {
    ...(row.payload as object | null),
    // A timer the cook added has a null step, which is part of the event and not an absent field.
    ...(row.stepIndex === null && row.type !== "timer_started" ? {} : { stepIndex: row.stepIndex }),
    id: row.id,
    type: row.type,
    at: row.at.getTime(),
  } as PlayerEvent;
}
