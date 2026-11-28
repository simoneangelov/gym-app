"use client";

import { useId, useRef } from "react";
import { useFormStatus } from "react-dom";

/**
 * A form's submit button that shows `pendingText` while the action runs. With `confirmText`
 * it first asks in a styled "Are you sure?" dialog (instead of the browser's confirm box)
 * and only submits on Yes.
 */
export function SubmitButton({
  children,
  className = "btn-primary",
  pendingText,
  confirmText,
  confirmLabel = "Yes, delete",
  confirmTone = "danger",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  pendingText?: string;
  confirmText?: string;
  confirmLabel?: string;
  /** The Yes button's color: red for deleting, the accent for anything else. */
  confirmTone?: "danger" | "accent";
}) {
  const { pending } = useFormStatus();
  const button = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        {...rest}
        ref={button}
        className={className}
        disabled={pending || rest.disabled}
        onClick={(e) => {
          if (confirmText) {
            e.preventDefault();
            dialog.current?.showModal();
          }
          rest.onClick?.(e);
        }}
      >
        {pending && pendingText ? pendingText : children}
      </button>

      {confirmText && (
        <dialog
          ref={dialog}
          aria-labelledby={titleId}
          // A click on the dimmed backdrop lands on the dialog element itself: treat it as No.
          onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
          className="m-auto w-[calc(100%-2rem)] max-w-xs rounded-3xl border border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
        >
          <div className="space-y-4 p-5">
            <div className="space-y-1.5">
              <h2 id={titleId} className="text-lg font-bold tracking-tight">
                Are you sure?
              </h2>
              <p className="text-sm text-zinc-400">{confirmText}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" autoFocus onClick={() => dialog.current?.close()} className="btn-ghost h-12">
                No
              </button>
              <button
                type="button"
                onClick={() => {
                  dialog.current?.close();
                  // Submit with this button as the submitter, so its name/value are sent too.
                  button.current?.form?.requestSubmit(button.current);
                }}
                className={`btn h-12 font-semibold text-zinc-950 hover:brightness-110 active:brightness-90 ${
                  confirmTone === "accent" ? "bg-accent" : "bg-red-400"
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
