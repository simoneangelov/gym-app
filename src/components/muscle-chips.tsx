"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { addCustomMuscle, listCustomMuscles } from "@/app/actions";
import {
  MAX_MUSCLE_NAME,
  MUSCLES,
  builtInParts,
  cleanMuscles,
  customTag,
  isPart,
  muscleChipLabel,
  muscleGroups,
  muscleLabel,
  rootOf,
  sortMuscles,
  type CustomMuscle,
} from "@/lib/muscles";
import { PlusIcon } from "./icons";

// Your own muscles and parts, loaded once per page (and again after you add one).
let customCache: Promise<CustomMuscle[]> | null = null;
export function loadCustomMuscles(fresh = false) {
  if (!customCache || fresh) customCache = listCustomMuscles().catch(() => []);
  return customCache;
}

/** Your own muscles and parts, once loaded (empty until then). */
export function useCustomMuscles() {
  const [mine, setMine] = useState<CustomMuscle[]>([]);
  useEffect(() => {
    let live = true;
    loadCustomMuscles().then((list) => live && setMine(list));
    return () => {
      live = false;
    };
  }, []);
  return [mine, setMine] as const;
}

/** Every main muscle to offer: the built-in ones, then your own, then any others in `extra`. */
export function rootChoices(mine: CustomMuscle[], extra: Iterable<string> = []) {
  return sortMuscles([...MUSCLES, ...mine.filter((c) => !c.parent).map((c) => c.name), ...[...extra].map(rootOf)]);
}

/** A muscle's parts to offer: built-in ones, then your own, then any others in `extra`. */
export function partChoices(root: string, mine: CustomMuscle[], extra: Iterable<string> = []) {
  return sortMuscles([
    ...builtInParts(root),
    ...mine.filter((c) => c.parent === root).map(customTag),
    ...[...extra].filter((t) => isPart(t) && rootOf(t) === root),
  ]);
}

const chipClass = (on: boolean, small = false) =>
  `rounded-full border transition active:scale-95 ${small ? "px-2.5 py-1 text-[13px]" : "px-3 py-1.5 text-sm"} ${
    on ? "border-accent bg-accent text-zinc-950" : "border-zinc-800 text-zinc-400 hover:text-zinc-100"
  }`;

const addChipClass = (small = false) =>
  `inline-flex items-center gap-1 rounded-full border border-dashed border-zinc-700 text-zinc-400 transition hover:text-zinc-100 active:scale-95 ${
    small ? "px-2.5 py-1 text-[13px]" : "px-3 py-1.5 text-sm"
  }`;

/**
 * Optional muscle picker, submitted as `muscles` (one input per tag) plus `muscles_set`, so
 * the server knows the form had them. Pick as many as you want; the first is the
 * main one, and "Make main" moves another to the front. A picked muscle opens a row of its parts (Shoulders → Front, Side, Rear delts), all
 * optional, with "+" to add your own part. "+ Your own" at the end adds a whole muscle.
 */
export function MuscleChips({ defaultValue }: { defaultValue?: unknown }) {
  const [value, setValue] = useState<string[]>(cleanMuscles(defaultValue));
  const [mine, setMine] = useCustomMuscles();
  const groups = muscleGroups(value);
  const roots = rootChoices(mine, value);

  type Group = { root: string; parts: string[] };
  const flat = (gs: Group[]) => gs.flatMap((g) => (g.parts.length ? g.parts : [g.root]));
  // A muscle that isn't picked yet joins as the last one; the first one is the main one.
  const withRoot = (gs: Group[], root: string): Group[] =>
    gs.some((g) => g.root === root) ? gs : [...gs, { root, parts: [] }];
  const update = (fn: (gs: Group[]) => Group[]) => setValue((v) => cleanMuscles(flat(fn(muscleGroups(v)))));

  const toggleRoot = (root: string) =>
    update((gs) => (gs.some((g) => g.root === root) ? gs.filter((g) => g.root !== root) : withRoot(gs, root)));

  const makeMain = (root: string) =>
    update((gs) => [...gs.filter((g) => g.root === root), ...gs.filter((g) => g.root !== root)]);

  // Parts are optional: with none picked, the muscle counts as a whole.
  const togglePart = (part: string, forceOn = false) =>
    update((gs) =>
      withRoot(gs, rootOf(part)).map((g) =>
        g.root !== rootOf(part)
          ? g
          : { ...g, parts: g.parts.includes(part) ? (forceOn ? g.parts : g.parts.filter((x) => x !== part)) : [...g.parts, part] },
      ),
    );

  const added = (tag: string) => {
    loadCustomMuscles(true).then(setMine);
    if (isPart(tag)) togglePart(tag, true);
    else update((gs) => withRoot(gs, tag));
  };

  return (
    <div className="space-y-2">
      <span className="text-sm text-zinc-400">
        Muscles worked <span className="text-zinc-600">· optional, pick any number</span>
      </span>
      <input type="hidden" name="muscles_set" value="1" />
      {cleanMuscles(value).map((m) => (
        <input key={m} type="hidden" name="muscles" value={m} />
      ))}
      <div role="group" aria-label="Muscles worked" className="flex flex-wrap gap-1.5">
        {roots.map((m) => {
          const on = groups.some((g) => g.root === m);
          return (
            <button key={m} type="button" aria-pressed={on} onClick={() => toggleRoot(m)} className={chipClass(on)}>
              {muscleLabel(m)}
            </button>
          );
        })}
        <AddMuscle parent="" onAdded={added} />
      </div>
      {groups.map((g, i) => (
        <div key={g.root} className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-2.5">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-zinc-500">
            <p className="min-w-0">
              <span className="font-semibold text-zinc-300">{muscleLabel(g.root)}</span>
              {groups.length > 1 && <span> · {i === 0 ? "main muscle" : "counts half"}</span>}
              {i === 0 && <span> · parts optional</span>}
            </p>
            {i > 0 && (
              <button
                type="button"
                onClick={() => makeMain(g.root)}
                aria-label={`Make ${muscleLabel(g.root)} the main muscle`}
                className="-my-1.5 -mr-1 shrink-0 px-1 py-1.5 font-semibold text-zinc-300 transition hover:text-accent active:scale-95"
              >
                Make main
              </button>
            )}
          </div>
          <div role="group" aria-label={`Parts of ${muscleLabel(g.root)}`} className="flex flex-wrap gap-1.5">
            {partChoices(g.root, mine, value).map((p) => {
              const on = g.parts.includes(p);
              return (
                <button key={p} type="button" aria-pressed={on} onClick={() => togglePart(p)} className={chipClass(on, true)}>
                  {muscleChipLabel(p)}
                </button>
              );
            })}
            <AddMuscle parent={g.root} onAdded={added} small />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * "+ Your own" chip that turns into a name box: adds your own muscle (parent "") or a part of
 * `parent`, then picks it.
 */
export function AddMuscle({ parent, onAdded, small = false }: { parent: string; onAdded: (tag: string) => void; small?: boolean }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (adding) input.current?.focus();
  }, [adding]);

  function add() {
    if (!draft.trim()) return setAdding(false);
    setError(null);
    start(async () => {
      const result = await addCustomMuscle(parent, draft);
      if (result.error || !result.tag) return setError(result.error ?? "Couldn't add it.");
      onAdded(result.tag);
      setDraft("");
      setAdding(false);
    });
  }

  if (!adding)
    return (
      <button type="button" onClick={() => (setError(null), setAdding(true))} className={addChipClass(small)}>
        <PlusIcon className="h-3.5 w-3.5" strokeWidth={2.5} />
        {parent ? "Add part" : "Your own"}
      </button>
    );

  return (
    <div className="basis-full">
      <div className="flex items-center gap-2">
        <input
          ref={input}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // Enter adds it; it must not submit the exercise form around it.
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              setAdding(false);
            }
          }}
          placeholder={parent ? `Part of ${muscleLabel(parent).toLowerCase()}, e.g. ${example(parent)}` : "e.g. Brachialis, Neck, Adductors"}
          aria-label={parent ? `New part of ${muscleLabel(parent)}` : "New muscle"}
          maxLength={MAX_MUSCLE_NAME}
          autoComplete="off"
          autoCapitalize="sentences"
          enterKeyHint="done"
          className="field h-10 min-w-0 flex-1 py-0 text-sm"
        />
        <button
          type="button"
          onClick={add}
          disabled={pending}
          className="h-10 shrink-0 rounded-full bg-accent px-4 text-sm font-semibold text-zinc-950 transition active:scale-95 disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add"}
        </button>
        <button
          type="button"
          onClick={() => (setDraft(""), setAdding(false))}
          className="h-10 shrink-0 px-1 text-sm text-zinc-400 hover:text-zinc-100"
        >
          Cancel
        </button>
      </div>
      {error && <p className="mt-1 text-sm text-amber-400">{error}</p>}
    </div>
  );
}

const EXAMPLES: Record<string, string> = {
  chest: "Inner chest",
  back: "Rhomboids",
  shoulders: "Rotator cuff",
  biceps: "Brachialis",
  triceps: "Lockout",
  forearms: "Grip",
  core: "Transverse abs",
  glutes: "Glute min",
  quads: "VMO",
  hamstrings: "Inner hams",
  calves: "Tibialis",
  full_body: "Power",
};
const example = (root: string) => EXAMPLES[root] ?? "Upper";
