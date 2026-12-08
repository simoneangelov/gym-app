"use client";

import { createContext, useContext, useTransition } from "react";
import { reorderWorkoutExercises } from "@/app/actions";
import { GripIcon } from "./icons";
import { DRAG_HANDLE_CLASS, useDragReorder } from "./use-drag-reorder";

type OnGrab = (e: React.PointerEvent) => void;
const GrabContext = createContext<((key: string) => OnGrab) | null>(null);

type Item = { key: string; ids: string[]; card: React.ReactNode };

/**
 * The live workout's cards, which can be put in any order by dragging a card's ⠿ handle (in
 * its top left corner), by mouse or finger. A superset moves as one card. The new order is
 * saved for this workout only, never the split's template.
 */
export function ReorderCards({
  workoutId,
  items: initial,
}: {
  workoutId: string;
  /** In order: each card's key, its exercises (top to bottom), and the card itself. */
  items: Item[];
}) {
  const [, start] = useTransition();
  const { items, dragging, grab, register } = useDragReorder(
    initial,
    (i: Item) => i.key,
    (next) => start(() => reorderWorkoutExercises(workoutId, next.flatMap((i) => i.ids))),
  );

  return (
    <GrabContext value={grab}>
      <div className="space-y-4">
        {items.map((item) => (
          <div
            key={item.key}
            ref={register(item.key)}
            className={`rounded-2xl transition-shadow ${
              dragging === item.key ? "relative z-10 shadow-2xl shadow-black/40 ring-2 ring-accent" : ""
            }`}
          >
            {item.card}
          </div>
        ))}
      </div>
    </GrabContext>
  );
}

/** A card's ⠿ handle, for its top left corner: press and drag to move the card up or down. */
export function DragHandle({ cardKey, label }: { cardKey: string; label: string }) {
  const grab = useContext(GrabContext);
  if (!grab) return null;
  return (
    <button
      type="button"
      aria-label={`Drag to move ${label}`}
      title="Drag to reorder"
      onPointerDown={grab(cardKey)}
      onContextMenu={(e) => e.preventDefault()}
      className={`-my-2 -ml-3 grid h-10 w-9 shrink-0 place-items-center rounded-xl text-zinc-500 transition hover:text-zinc-300 active:bg-zinc-800/50 active:text-accent ${DRAG_HANDLE_CLASS}`}
    >
      <GripIcon className="h-5 w-5" />
    </button>
  );
}
