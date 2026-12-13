"use client";

import { useEffect, useRef } from "react";
import { XIcon } from "@/components/icons";
import { loadCustomMuscles, useCustomMuscles } from "@/components/muscle-chips";
import { MuscleEditor } from "@/components/muscle-editor";
import { PICKER_SHEET, PICKER_SHEET_BODY } from "@/components/sheet";

/**
 * Log → Exercises → Muscle filter → "Edit muscles…": a sheet listing every muscle and its
 * parts, where you add your own (Brachialis, or a part of any muscle) and rename or delete them.
 */
export function MusclesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mine, setMine] = useCustomMuscles();

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
        ref={dialog}
        aria-labelledby="muscles-title"
        onClose={() => onClose()}
        onClick={(e) => e.target === e.currentTarget && onClose()}
        className={PICKER_SHEET}
      >
        {open && (
          <div className={PICKER_SHEET_BODY}>
            <div className="mb-1 flex items-start justify-between gap-3">
              <h2 id="muscles-title" className="text-xl font-bold tracking-tight">
                Muscles
              </h2>
              <button
                type="button"
                onClick={() => onClose()}
                aria-label="Close"
                className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
              >
                <XIcon className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-3 text-sm text-zinc-400">
              What you can tag exercises with, and the parts of each muscle. Add your own muscle, or a part of any muscle.
            </p>
            <div className="no-scrollbar -mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-1">
              <MuscleEditor custom={mine} onChange={() => loadCustomMuscles(true).then(setMine)} />
            </div>
          </div>
        )}
      </dialog>
  );
}
