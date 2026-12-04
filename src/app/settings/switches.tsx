"use client";

import { useOptimistic, useTransition } from "react";

/**
 * An on/off switch that saves through a server action. It flips the moment it's tapped and
 * saves in the background (and still works as a plain form before any JS loads).
 */
export function SwitchRow({
  action,
  name = "value",
  on,
  title,
  help,
}: {
  action: (formData: FormData) => Promise<void>;
  /** The form field the new value goes in ("true"/"false"). */
  name?: string;
  on: boolean;
  title: string;
  /** The help line for each state. */
  help: { on: string; off: string } | string;
}) {
  const [shown, setShown] = useOptimistic(on);
  const [, start] = useTransition();
  return (
    <form
      action={action}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          setShown(!shown);
          await action(fd);
        });
      }}
    >
      <input type="hidden" name={name} value={String(!shown)} />
      <button role="switch" aria-checked={shown} className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm">
        <span>
          {title}
          <span className="block text-xs text-zinc-500">{typeof help === "string" ? help : shown ? help.on : help.off}</span>
        </span>
        <span aria-hidden className={`relative h-7 w-12 shrink-0 rounded-full transition ${shown ? "bg-accent" : "bg-zinc-700"}`}>
          <span
            className={`absolute top-1 h-5 w-5 rounded-full bg-zinc-950 shadow transition-all ${shown ? "left-6" : "left-1"}`}
          />
        </span>
      </button>
    </form>
  );
}

/** Pounds or kilograms: the picked one lights up at once and saves in the background. */
export function UnitPicker({ action, unit }: { action: (formData: FormData) => Promise<void>; unit: "lb" | "kg" }) {
  const [shown, setShown] = useOptimistic(unit);
  const [, start] = useTransition();
  return (
    <form
      action={action}
      onSubmit={(e) => {
        e.preventDefault();
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        const next = submitter?.value === "kg" ? "kg" : "lb";
        if (next === shown) return;
        const fd = new FormData();
        fd.set("unit", next);
        start(async () => {
          setShown(next);
          await action(fd);
        });
      }}
      className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-800 p-1"
      aria-label="Weight unit"
    >
      {(["lb", "kg"] as const).map((u) => (
        <button
          key={u}
          name="unit"
          value={u}
          aria-pressed={u === shown}
          className={`h-10 rounded-[10px] text-sm font-medium transition ${
            u === shown ? "bg-accent text-zinc-950" : "text-zinc-400 hover:text-zinc-100"
          }`}
        >
          {u === "lb" ? "Pounds (lb)" : "Kilograms (kg)"}
        </button>
      ))}
    </form>
  );
}
