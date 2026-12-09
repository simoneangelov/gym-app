"use client";

import { useEffect, useRef } from "react";

/**
 * Saves a weight × reps form on its own, a moment after typing stops, once both boxes have a
 * number (for dumbbells, either weight box). Use the returned `onInput` as the form's onInput (input events bubble); call
 * `flush(form)` to save right away (Return on the keyboard, or leaving the form). It calls
 * `save` directly rather than submitting the form, because a submitted form action resets
 * its fields afterwards, which would wipe anything typed while the save was running. The
 * same values are never sent twice in a row.
 */
export function useAutoSubmit(save: (data: FormData) => void, delay = 500) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSent = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const run = (form: HTMLFormElement) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const data = new FormData(form);
    const weight = String(data.get("weight") ?? "").trim();
    // Dumbbells have a second weight box; either one will do (one dumbbell).
    const weight2 = String(data.get("weight2") ?? "").trim();
    const reps = String(data.get("reps") ?? "").trim();
    if ((!weight && !weight2) || !reps || !form.checkValidity()) return;
    const key = `${weight}+${weight2}×${reps}`;
    if (key === lastSent.current) return;
    lastSent.current = key;
    save(data);
  };

  const onInput = (e: React.FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => run(form), delay);
  };
  return { onInput, flush: run };
}
