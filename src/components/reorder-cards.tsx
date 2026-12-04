"use client";

import { createContext, useContext, useEffect, useRef, useState, useTransition } from "react";
import { reorderWorkoutExercises } from "@/app/actions";
import { GripIcon } from "./icons";

type OnGrab = (e: React.PointerEvent<HTMLButtonElement>) => void;
const GrabContext = createContext<((key: string) => OnGrab) | null>(null);

/**
 * The live workout's cards, which can be put in any order by dragging a card's ⠿ handle (in
 * its header, next to ⋯). A superset moves as one card. The new order is saved for this
 * workout only, never the split's template.
 */
export function ReorderCards({
  workoutId,
  items: initial,
}: {
  workoutId: string;
  /** In order: each card's key, its exercises (top to bottom), and the card itself. */
  items: { key: string; ids: string[]; card: React.ReactNode }[];
}) {
  // Local order while dragging; reset whenever the server sends a new list.
  const [items, setItems] = useState(initial);
  const [seen, setSeen] = useState(initial);
  if (initial !== seen) {
    setSeen(initial);
    setItems(initial);
  }
  const [, start] = useTransition();
  const refs = useRef(new Map<string, HTMLDivElement>());
  const [dragging, setDragging] = useState<string | null>(null);
  // The same, readable right away in the pointer handlers (state lags a render behind).
  const dragRef = useRef<string | null>(null);
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  const startDrag = (key: string | null) => {
    dragRef.current = key;
    setDragging(key);
  };

  // As the finger passes another card's middle, they trade places. Near the top or bottom of
  // the screen the page scrolls along.
  const onMove = (e: React.PointerEvent) => {
    const key = dragRef.current;
    if (key === null) return;
    const edge = 90;
    if (e.clientY < edge) window.scrollBy(0, -12);
    else if (e.clientY > window.innerHeight - edge) window.scrollBy(0, 12);
    const list = itemsRef.current;
    const from = list.findIndex((i) => i.key === key);
    let target = from;
    list.forEach((item, i) => {
      const el = refs.current.get(item.key);
      if (!el || i === from) return;
      const r = el.getBoundingClientRect();
      const mid = r.top + r.height / 2;
      if (i < from && e.clientY < mid) target = Math.min(target, i);
      if (i > from && e.clientY > mid) target = Math.max(target, i);
    });
    if (target !== from) {
      const next = [...list];
      const [moved] = next.splice(from, 1);
      next.splice(target, 0, moved);
      itemsRef.current = next;
      setItems(next);
    }
  };
  const onEnd = () => {
    if (dragRef.current === null) return;
    startDrag(null);
    const ids = itemsRef.current.flatMap((i) => i.ids);
    if (ids.join() !== initial.flatMap((i) => i.ids).join()) start(() => reorderWorkoutExercises(workoutId, ids));
  };

  const grab = (key: string) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    // Every move and the release come to the handle (and up to the list), wherever the finger goes.
    e.currentTarget.setPointerCapture(e.pointerId);
    startDrag(key);
  };

  return (
    <GrabContext value={grab}>
      <div className="space-y-4" onPointerMove={onMove} onPointerUp={onEnd} onPointerCancel={onEnd}>
        {items.map((item) => (
          <div
            key={item.key}
            ref={(el) => {
              if (el) refs.current.set(item.key, el);
              else refs.current.delete(item.key);
            }}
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

/** A card's ⠿ handle: press and drag to move the card up or down. */
export function DragHandle({ cardKey, label }: { cardKey: string; label: string }) {
  const grab = useContext(GrabContext);
  if (!grab) return null;
  return (
    <button
      type="button"
      aria-label={`Drag to move ${label}`}
      title="Drag to reorder"
      onPointerDown={grab(cardKey)}
      // touch-action none so dragging doesn't scroll the page.
      className="grid h-9 w-8 cursor-grab touch-none place-items-center text-zinc-600 transition hover:text-zinc-300 active:cursor-grabbing"
    >
      <GripIcon className="h-5 w-5" />
    </button>
  );
}
