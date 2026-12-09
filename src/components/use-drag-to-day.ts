"use client";

import { useEffect, useRef, useState } from "react";

/** Hold this long (ms) on a day, with a finger, to pick up what's on it. */
const HOLD_MS = 350;
/** A finger that moves this far (px) before the hold is up is scrolling, not dragging. */
const TOUCH_SLOP = 10;
/** A mouse that moves this far (px) with the button down starts a drag. */
const MOUSE_SLOP = 6;

export type DayDrag = { from: string; label: string; x: number; y: number; over: string | null };

/**
 * Drag what's on a calendar day onto another day. The same approach as useDragReorder, so it
 * works on phones:
 * - with a finger, hold the day for a moment, then drag (a quick swipe still scrolls the page);
 *   with a mouse, just drag;
 * - moves and the release are heard on the window, and while dragging touchmove is cancelled
 *   (a listener added up front, not passive), so iOS Safari never turns it into a scroll;
 * - the day under the finger is found with elementFromPoint: day cells carry `data-day`.
 * Near the top or bottom of `scroller` (the full-screen calendar) or of the screen, it scrolls
 * along. On release over another day, `onDrop(from, to)`; the click that follows is swallowed,
 * so the day isn't also picked.
 */
export function useDragToDay(onDrop: (from: string, to: string) => void, scroller?: React.RefObject<HTMLElement | null>) {
  const [drag, setDrag] = useState<DayDrag | null>(null);
  const dragRef = useRef<DayDrag | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const latest = useRef(onDrop);
  useEffect(() => {
    latest.current = onDrop;
  });

  useEffect(() => {
    // Registered once, not passive, so it can stop the page from scrolling under a drag.
    const noScroll = (e: TouchEvent) => {
      if (dragRef.current && e.cancelable) e.preventDefault();
    };
    window.addEventListener("touchmove", noScroll, { passive: false });
    return () => {
      window.removeEventListener("touchmove", noScroll);
      stop.current?.();
    };
  }, []);

  const set = (next: DayDrag | null) => {
    dragRef.current = next;
    setDrag(next);
  };

  /** The day cell's onPointerDown, for a day with something to move (`label` names it). */
  const press = (day: string, label: string) => (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    stop.current?.();
    const touch = e.pointerType !== "mouse";
    const start = { x: e.clientX, y: e.clientY };
    let at = start;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const begin = () => {
      set({ from: day, label, x: at.x, y: at.y, over: day });
      navigator.vibrate?.(10);
    };
    const dayAt = (x: number, y: number) =>
      document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-day]")?.dataset.day ?? null;

    // While a finger or the mouse rests near an edge, keep scrolling.
    let raf = 0;
    const edgeScroll = () => {
      if (!dragRef.current) return;
      const box = scroller?.current?.isConnected ? scroller.current.getBoundingClientRect() : null;
      const top = box ? box.top : 0;
      const bottom = box ? box.bottom : window.innerHeight;
      const edge = 70;
      const dy = at.y < top + edge ? -10 : at.y > bottom - edge ? 10 : 0;
      if (dy) {
        if (box) scroller!.current!.scrollBy(0, dy);
        else window.scrollBy(0, dy);
        set({ ...dragRef.current, over: dayAt(at.x, at.y) });
      }
      raf = requestAnimationFrame(edgeScroll);
    };

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      at = { x: ev.clientX, y: ev.clientY };
      const moved = Math.hypot(at.x - start.x, at.y - start.y);
      if (!dragRef.current) {
        if (touch && moved > TOUCH_SLOP) end(false); // scrolling
        else if (!touch && moved > MOUSE_SLOP) {
          begin();
          raf = requestAnimationFrame(edgeScroll);
        }
        return;
      }
      set({ ...dragRef.current, x: at.x, y: at.y, over: dayAt(at.x, at.y) });
    };
    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId) end(ev.type === "pointerup");
    };
    // Android opens a menu on a long press; no text selection either.
    const noMenu = (ev: Event) => ev.preventDefault();

    function end(drop: boolean) {
      stop.current?.();
      const d = dragRef.current;
      if (!d) return;
      set(null);
      // The click after a drag would pick the day; swallow it.
      const swallow = (ev: MouseEvent) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      window.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 400);
      if (drop && d.over && d.over !== d.from) latest.current(d.from, d.over);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("contextmenu", noMenu);
    window.addEventListener("selectstart", noMenu);
    if (touch)
      timer = setTimeout(() => {
        begin();
        raf = requestAnimationFrame(edgeScroll);
      }, HOLD_MS);
    stop.current = () => {
      if (timer) clearTimeout(timer);
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("contextmenu", noMenu);
      window.removeEventListener("selectstart", noMenu);
      stop.current = null;
    };
  };

  return { drag, press };
}

/** For a draggable day: no long-press menu or text selection when held. */
export const DRAGGABLE_DAY_CLASS = "select-none [-webkit-touch-callout:none] [-webkit-user-select:none]";
