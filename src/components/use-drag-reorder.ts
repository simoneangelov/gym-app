"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Drag-to-reorder for a vertical list, by a handle on each item. Works with a mouse and with
 * a finger on phones:
 * - moves and the release are heard on the window, so the drag keeps going wherever the finger
 *   goes, even while React moves the dragged card in the page;
 * - while dragging, touchmove is cancelled (a listener added up front, not passive), so iOS
 *   Safari never turns the drag into a page scroll and cancels it.
 * Give the handle `DRAG_HANDLE_CLASS` too (touch-action none, no text selection or callout).
 *
 * As the finger passes another item's middle, they trade places. Near the top or bottom of
 * the screen the page scrolls along. On release, `onDrop` gets the new order if it changed.
 * The local order resets whenever `initial` changes (the server sent a new list).
 */
export function useDragReorder<T>(initial: T[], keyOf: (item: T) => string, onDrop: (next: T[]) => void) {
  const [items, setItems] = useState(initial);
  const [seen, setSeen] = useState(initial);
  if (initial !== seen) {
    setSeen(initial);
    setItems(initial);
  }
  const [dragging, setDragging] = useState<string | null>(null);

  // The same, readable right away in the event handlers (state lags a render behind).
  const dragRef = useRef<string | null>(null);
  const itemsRef = useRef(items);
  const els = useRef(new Map<string, HTMLElement>());
  const latest = useRef({ initial, keyOf, onDrop });
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => {
    itemsRef.current = items;
    latest.current = { initial, keyOf, onDrop };
  });

  useEffect(() => {
    // Registered once, not passive, so it can stop the page from scrolling under a drag.
    const noScroll = (e: TouchEvent) => {
      if (dragRef.current !== null && e.cancelable) e.preventDefault();
    };
    window.addEventListener("touchmove", noScroll, { passive: false });
    return () => {
      window.removeEventListener("touchmove", noScroll);
      stop.current?.();
    };
  }, []);

  const move = (y: number) => {
    const key = dragRef.current;
    if (key === null) return;
    const edge = 90;
    if (y < edge) window.scrollBy(0, -12);
    else if (y > window.innerHeight - edge) window.scrollBy(0, 12);
    const { keyOf } = latest.current;
    const list = itemsRef.current;
    const from = list.findIndex((i) => keyOf(i) === key);
    if (from < 0) return;
    let target = from;
    list.forEach((item, i) => {
      const el = els.current.get(keyOf(item));
      if (!el || i === from) return;
      const r = el.getBoundingClientRect();
      const mid = r.top + r.height / 2;
      if (i < from && y < mid) target = Math.min(target, i);
      if (i > from && y > mid) target = Math.max(target, i);
    });
    if (target !== from) {
      const next = [...list];
      const [moved] = next.splice(from, 1);
      next.splice(target, 0, moved);
      itemsRef.current = next;
      setItems(next);
    }
  };

  const end = () => {
    stop.current?.();
    if (dragRef.current === null) return;
    dragRef.current = null;
    setDragging(null);
    const { initial, keyOf, onDrop } = latest.current;
    const next = itemsRef.current;
    if (next.map(keyOf).join() !== initial.map(keyOf).join()) onDrop(next);
  };

  /** The handle's onPointerDown. */
  const grab = (key: string) => (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    stop.current?.();
    dragRef.current = key;
    setDragging(key);
    navigator.vibrate?.(8);
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId) move(ev.clientY);
    };
    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId) end();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    stop.current = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      stop.current = null;
    };
  };

  /** Ref callback for an item's element, used to find where the finger is. */
  const register = (key: string) => (el: HTMLElement | null) => {
    if (el) els.current.set(key, el);
    else els.current.delete(key);
  };

  return { items, dragging, grab, register };
}

/** For a drag handle: no page scroll, text selection or long-press menu when touched. */
export const DRAG_HANDLE_CLASS =
  "cursor-grab touch-none select-none [-webkit-touch-callout:none] [-webkit-user-select:none] active:cursor-grabbing";
