"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  addTemplateExercise,
  deleteWorkoutTypeAndReturn,
  removeTemplateExercise,
  supersetTemplateExercise,
  reorderTemplate,
  unlinkTemplateExercise,
  updateWorkoutType,
} from "@/app/actions";
import { EditExerciseDialog } from "@/components/edit-exercise-button";
import { EQUIPMENT_LABELS, isEquipment } from "@/lib/sets";
import { ExercisePicker, type ExerciseChoice } from "@/components/exercise-picker";
import { DotsIcon, LinkIcon, PencilIcon, PlusIcon, TrashIcon, UnlinkIcon, XIcon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import { supersetColor } from "@/components/superset-colors";
import { DAY_SHORT, cleanDays } from "@/lib/schedule";
import { ScheduleDays } from "./schedule-days";

export type TemplateItem = {
  exerciseId: string;
  name: string;
  equipment: string | null;
  description: string | null;
  /** Template exercises sharing a key are a superset. */
  supersetKey: string | null;
};

/** Consecutive items with the same superset key form one block (a lone exercise is its own). */
function toBlocks(items: TemplateItem[]) {
  const blocks: TemplateItem[][] = [];
  for (const it of items) {
    const prev = blocks.at(-1);
    if (prev && it.supersetKey && prev[0].supersetKey === it.supersetKey) prev.push(it);
    else blocks.push([it]);
  }
  return blocks;
}

function Pill({ equipment }: { equipment: string | null }) {
  if (!isEquipment(equipment)) return null;
  return (
    <span className="shrink-0 rounded-full bg-(--pill-bg) px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em] text-(--pill-fg)">
      {EQUIPMENT_LABELS[equipment]}
    </span>
  );
}

/** Six dots: "grab here to drag". */
function GripIcon(p: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
      {[8, 16].map((x) => [6, 12, 18].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />))}
    </svg>
  );
}

/** The ⋯ menu on one template exercise: Edit, Superset with…, Remove from superset, Remove. */
function ItemMenu({
  typeId,
  item,
  others,
  library,
}: {
  typeId: string;
  item: TemplateItem;
  /** The template's other exercises (those in this one's superset aren't offered). */
  others: TemplateItem[];
  /** All of your exercises, most recently used first. */
  library: ExerciseChoice[];
}) {
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [linking, setLinking] = useState(false);
  const [, start] = useTransition();
  const [linkPending, startLink] = useTransition();
  const [linkError, setLinkError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const linkDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!menu) return;
    const outside = (e: Event) => !wrap.current?.contains(e.target as Node) && setMenu(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [menu]);
  useEffect(() => {
    const d = linkDialog.current;
    if (linking && d && !d.open) d.showModal();
    if (!linking && d?.open) d.close();
  }, [linking]);

  const run = (action: (fd: FormData) => Promise<void>, extra: Record<string, string> = {}) => {
    const fd = new FormData();
    fd.set("workout_type_id", typeId);
    fd.set("exercise_id", item.exerciseId);
    for (const [k, v] of Object.entries(extra)) fd.set(k, v);
    start(() => action(fd));
  };
  const row = "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition hover:bg-zinc-800";
  // Superset with: any of your exercises (most recent first), except this one and the ones
  // already in its superset.
  const skip = new Set([
    item.exerciseId,
    ...others.filter((o) => item.supersetKey && o.supersetKey === item.supersetKey).map((o) => o.exerciseId),
  ]);
  const choices = library.filter((e) => !skip.has(e.id));
  const link = (fd: FormData) =>
    startLink(async () => {
      fd.set("workout_type_id", typeId);
      fd.set("exercise_id", item.exerciseId);
      const result = await supersetTemplateExercise(undefined, fd);
      if (result?.error) setLinkError(result.error);
      else setLinking(false);
    });

  return (
    <div ref={wrap} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setMenu((m) => !m)}
        aria-label={`More for ${item.name}`}
        aria-expanded={menu}
        className="grid h-9 w-9 place-items-center rounded-full text-zinc-500 transition hover:text-zinc-100 active:scale-95"
      >
        <DotsIcon className="h-5 w-5" />
      </button>
      {menu && (
        <div role="menu" className="card absolute top-full right-0 z-30 mt-1 w-60 bg-zinc-900 p-1 shadow-xl shadow-black/20">
          <button type="button" role="menuitem" className={row} onClick={() => (setMenu(false), setEditing(true))}>
            <PencilIcon className="h-[18px] w-[18px] text-zinc-400" /> Edit exercise
          </button>
          <button
            type="button"
            role="menuitem"
            className={row}
            onClick={() => (setMenu(false), setLinkError(null), setPendingId(null), setLinking(true))}
          >
            <LinkIcon className="h-[18px] w-[18px] text-zinc-400" /> Superset with…
          </button>
          {item.supersetKey && (
            <button type="button" role="menuitem" className={row} onClick={() => (setMenu(false), run(unlinkTemplateExercise))}>
              <UnlinkIcon className="h-[18px] w-[18px] text-zinc-400" /> Remove from superset
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            className={`${row} text-red-400`}
            onClick={() => (setMenu(false), run(removeTemplateExercise))}
          >
            <TrashIcon className="h-[18px] w-[18px]" /> Remove from template
          </button>
        </div>
      )}

      <EditExerciseDialog
        open={editing}
        onClose={() => setEditing(false)}
        id={item.exerciseId}
        name={item.name}
        equipment={item.equipment}
        description={item.description}
      />

      {/* Superset with: this template's exercises, any of yours, or a new one. */}
      <dialog
        ref={linkDialog}
        aria-label={`Superset ${item.name} with`}
        onClose={() => setLinking(false)}
        onClick={(e) => e.target === e.currentTarget && setLinking(false)}
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-3xl border border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        {linking && (
          <div className="flex max-h-[85dvh] flex-col p-5">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-bold tracking-tight">Superset</h2>
                <p className="truncate text-sm text-zinc-400">{item.name} with…</p>
              </div>
              <button
                type="button"
                onClick={() => setLinking(false)}
                aria-label="Close"
                className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
              >
                <XIcon className="h-5 w-5" />
              </button>
            </div>
            <ExercisePicker
              exercises={choices}
              pending={linkPending}
              pendingId={pendingId}
              error={linkError}
              recentLimit={5}
              onPick={(e) => {
                setPendingId(e.id);
                setLinkError(null);
                const fd = new FormData();
                fd.set("other_exercise_id", e.id);
                link(fd);
              }}
              onCreate={link}
            />
          </div>
        )}
      </dialog>
    </div>
  );
}

/** One exercise row inside a block. */
function ItemRow({
  typeId,
  item,
  others,
  library,
  colorIndex,
}: {
  typeId: string;
  item: TemplateItem;
  others: TemplateItem[];
  library: ExerciseChoice[];
  colorIndex?: number;
}) {
  const color = colorIndex === undefined ? null : supersetColor(colorIndex);
  return (
    <div
      className={`flex min-h-12 items-center gap-2 ${color ? `rounded-lg border-l-[3px] pl-3 ${color.row}` : ""}`}
      style={color?.vars}
    >
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold break-words text-(--set-ink,inherit)">{item.name}</span>
          <Pill equipment={item.equipment} />
        </span>
        {item.description && <span className="mt-0.5 block text-xs text-zinc-500">{item.description}</span>}
      </span>
      <ItemMenu typeId={typeId} item={item} others={others} library={library} />
    </div>
  );
}

/**
 * A split workout's template page: rename it or change its times per week, and set the
 * exercises it starts with. Drag the handle to reorder, ⋯ to edit, superset or remove.
 */
export function TemplateEditor({
  type,
  items: initial,
  exercises,
}: {
  type: { id: string; name: string; per_week: number; days: number[] };
  items: TemplateItem[];
  exercises: ExerciseChoice[];
}) {
  // Local order while dragging; reset whenever the server sends a new list.
  const [items, setItems] = useState(initial);
  const [seen, setSeen] = useState(initial);
  if (initial !== seen) {
    setSeen(initial);
    setItems(initial);
  }
  const blocks = toBlocks(items);
  const [, start] = useTransition();
  const blockRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [dragging, setDragging] = useState<number | null>(null);
  // The same, but readable right away in the pointer handlers (state lags a render behind).
  const dragRef = useRef<number | null>(null);
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  const startDrag = (i: number | null) => {
    dragRef.current = i;
    setDragging(i);
  };
  const [editingHeader, setEditingHeader] = useState(false);

  // Drag a block by its handle: as the finger passes another block's middle, they swap.
  const onDragMove = (e: React.PointerEvent) => {
    const from = dragRef.current;
    if (from === null) return;
    const y = e.clientY;
    let target = from;
    blockRefs.current.forEach((el, i) => {
      if (!el || i === from) return;
      const r = el.getBoundingClientRect();
      const mid = r.top + r.height / 2;
      if (i < from && y < mid) target = Math.min(target, i);
      if (i > from && y > mid) target = Math.max(target, i);
    });
    if (target !== from) {
      const next = toBlocks(itemsRef.current);
      const [moved] = next.splice(from, 1);
      next.splice(target, 0, moved);
      itemsRef.current = next.flat();
      setItems(itemsRef.current);
      startDrag(target);
    }
  };
  const onDragEnd = () => {
    if (dragRef.current === null) return;
    startDrag(null);
    const ids = itemsRef.current.map((i) => i.exerciseId);
    if (ids.join() !== initial.map((i) => i.exerciseId).join()) start(() => reorderTemplate(type.id, ids));
  };

  // Add exercise dialog.
  const addDialog = useRef<HTMLDialogElement>(null);
  const [session, setSession] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, startAdd] = useTransition();
  const submit = (fd: FormData) =>
    startAdd(async () => {
      fd.set("workout_type_id", type.id);
      const result = await addTemplateExercise(undefined, fd);
      if (result?.error) setError(result.error);
      else addDialog.current?.close();
    });
  const inTemplate = new Set(items.map((i) => i.exerciseId));

  return (
    <div className="space-y-4">
      {/* Name and times per week; the pencil edits them in place. */}
      {editingHeader ? (
        <form
          action={async (fd) => {
            await updateWorkoutType(fd);
            setEditingHeader(false);
          }}
          className="card space-y-2 p-4"
        >
          <input type="hidden" name="id" value={type.id} />
          <div className="flex gap-2">
            <input
              name="type_name"
              defaultValue={type.name}
              required
              maxLength={40}
              autoFocus
              autoComplete="off"
              autoCapitalize="words"
              aria-label="Workout name"
              className="field"
            />
            {/* With days picked, times per week follows them (set below), so no picker here. */}
            {type.days.length ? (
              <input type="hidden" name="per_week" value={type.per_week} />
            ) : (
              <select name="per_week" defaultValue={String(type.per_week)} aria-label="Times per week" className="field w-24 shrink-0 px-2">
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {n}× / wk
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setEditingHeader(false)} className="btn-ghost">
              Cancel
            </button>
            <SubmitButton className="btn-primary" pendingText="Saving…">
              Save
            </SubmitButton>
          </div>
        </form>
      ) : (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-black tracking-tight break-words">{type.name}</h1>
            <p className="text-sm text-zinc-500">
              {type.days.length ? cleanDays(type.days).map((d) => DAY_SHORT[d]).join(" · ") : `${type.per_week}× / week`}
            </p>
          </div>
          {/* Edit (pencil) and delete (trash) side by side. */}
          <div className="-mr-2 flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => setEditingHeader(true)}
              aria-label={`Rename ${type.name}`}
              className="grid h-10 w-10 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
            >
              <PencilIcon className="h-[18px] w-[18px]" />
            </button>
            <form action={deleteWorkoutTypeAndReturn}>
              <input type="hidden" name="id" value={type.id} />
              <SubmitButton
                className="grid h-10 w-10 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-red-400 active:scale-95"
                confirmText={`Delete ${type.name} from your split? Workouts you already logged keep their name.`}
                aria-label={`Delete ${type.name}`}
              >
                <TrashIcon className="h-[18px] w-[18px]" />
              </SubmitButton>
            </form>
          </div>
        </div>
      )}

      <ScheduleDays typeId={type.id} days={type.days} />

      <section className="space-y-2">
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Template</h2>
        <ul className="space-y-2" onPointerMove={onDragMove} onPointerUp={onDragEnd} onPointerCancel={onDragEnd}>
          {blocks.map((block, bi) => {
            const isGroup = block.length > 1;
            return (
              <li
                key={block.map((b) => b.exerciseId).join("+")}
                ref={(el) => {
                  blockRefs.current[bi] = el;
                }}
                className={`flex items-stretch gap-1 rounded-2xl border bg-zinc-900 py-2 pr-2 transition-shadow ${
                  dragging === bi ? "border-accent shadow-lg shadow-black/30" : "border-zinc-800/80"
                }`}
              >
                {/* Drag handle: touch-action none so dragging doesn't scroll the page. */}
                <button
                  type="button"
                  aria-label={`Drag to reorder ${block.map((b) => b.name).join(" + ")}`}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    startDrag(bi);
                  }}
                  className="grid w-9 shrink-0 cursor-grab touch-none place-items-center text-zinc-600 active:cursor-grabbing"
                >
                  <GripIcon className="h-5 w-5" />
                </button>
                <div className="min-w-0 flex-1 space-y-1">
                  {isGroup && (
                    <p className="pt-1 text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
                      {block.length === 2 ? "Superset" : block.length === 3 ? "Triset" : `Giant set · ${block.length}`}
                    </p>
                  )}
                  {block.map((item, i) => (
                    <ItemRow
                      key={item.exerciseId}
                      typeId={type.id}
                      item={item}
                      others={items.filter((o) => o.exerciseId !== item.exerciseId)}
                      library={exercises}
                      colorIndex={isGroup ? i : undefined}
                    />
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
        {items.length === 0 && <p className="card p-4 text-sm text-zinc-500">No exercises yet.</p>}

        <button
          type="button"
          onClick={() => {
            setSession((n) => n + 1);
            setPendingId(null);
            setError(null);
            addDialog.current?.showModal();
          }}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-accent/40 bg-accent/8 text-sm font-bold text-accent transition hover:bg-accent/12 active:scale-[0.99]"
        >
          <span className="grid h-6 w-6 place-items-center rounded-full bg-accent text-zinc-950">
            <PlusIcon className="h-3.5 w-3.5" strokeWidth={3} />
          </span>
          Add exercise
        </button>
      </section>

      <dialog
        ref={addDialog}
        aria-label={`Add an exercise to ${type.name}`}
        onClick={(e) => e.target === e.currentTarget && addDialog.current?.close()}
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-3xl border border-zinc-800 bg-bg p-0 text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="flex max-h-[85dvh] flex-col p-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl font-bold tracking-tight">Add exercise</h2>
              <p className="truncate text-sm text-zinc-400">to {type.name}</p>
            </div>
            <button
              type="button"
              onClick={() => addDialog.current?.close()}
              aria-label="Close"
              className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </div>
          <ExercisePicker
            key={session}
            exercises={exercises.filter((e) => !inTemplate.has(e.id))}
            pending={adding}
            pendingId={pendingId}
            error={error}
            onPick={(e) => {
              setPendingId(e.id);
              setError(null);
              const fd = new FormData();
              fd.set("exercise_id", e.id);
              submit(fd);
            }}
            onCreate={submit}
          />
        </div>
      </dialog>
    </div>
  );
}
