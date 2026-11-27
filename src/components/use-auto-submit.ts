"use client";

import { useEffect, useRef } from "react";

/**
 * Saves a weight × reps form on its own, a moment after typing stops, once both boxes have a
 * number. Pass the returned handler as the form's onInput (input events bubble). It calls
 * `save` directly rather than submitting the form, because a submitted form action resets
 * its fields afterwards, which would wipe anything typed while the save was running. The
 * same values are never sent twice in a row.
 */
export function useAutoSubmit(save: (data: FormData) => void, delay = 700) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSent = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return (e: React.FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const data = new FormData(form);
      const weight = String(data.get("weight") ?? "").trim();
      const reps = String(data.get("reps") ?? "").trim();
      if (!weight || !reps || !form.checkValidity()) return;
      const key = `${weight}×${reps}`;
      if (key === lastSent.current) return;
      lastSent.current = key;
      save(data);
    }, delay);
  };
}
