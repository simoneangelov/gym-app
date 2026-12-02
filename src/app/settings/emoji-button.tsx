"use client";

import dynamic from "next/dynamic";
import { useRef, useState, useTransition } from "react";
// Types only: a value import would pull the whole picker into the Settings page's first load
// instead of loading it when opened.
import type { EmojiStyle, Theme as PickerTheme } from "emoji-picker-react";
import { setEmoji } from "@/app/actions";
import { XIcon } from "@/components/icons";
import type { Theme } from "@/lib/theme";

// The full emoji set is large, so the picker loads only when it is first opened.
const EmojiPicker = dynamic(() => import("emoji-picker-react"), {
  ssr: false,
  loading: () => <div className="grid h-[420px] place-items-center text-sm text-zinc-500">Loading emojis…</div>,
});

/**
 * Round button showing your emoji (or a smiley placeholder). Opens a dialog with every emoji,
 * searchable, to pick the one shown next to your name.
 */
export function EmojiButton({ emoji, theme }: { emoji: string | null; theme: Theme }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(emoji);
  const [pending, start] = useTransition();

  const save = (value: string) => {
    setShown(value || null);
    dialog.current?.close();
    const fd = new FormData();
    fd.set("emoji", value);
    start(() => setEmoji(fd));
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
        aria-label={shown ? `Your emoji: ${shown}. Change it` : "Choose an emoji"}
        className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-zinc-800 bg-zinc-900 text-2xl transition active:scale-95 ${
          pending ? "opacity-60" : ""
        }`}
      >
        {shown ?? <span className="text-xl grayscale opacity-50">🙂</span>}
      </button>

      <dialog
        ref={dialog}
        aria-label="Choose your emoji"
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-zinc-800 bg-bg p-0 text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold tracking-tight">Your emoji</h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="-mr-2 grid h-10 w-10 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </div>
          {open && (
            <EmojiPicker
              onEmojiClick={(e) => save(e.emoji)}
              emojiStyle={"native" as EmojiStyle}
              theme={(theme === "dark" ? "dark" : "light") as PickerTheme}
              width="100%"
              height={420}
              lazyLoadEmojis
              previewConfig={{ showPreview: false }}
              searchPlaceholder="Search emojis"
              style={
                {
                  "--epr-bg-color": "var(--color-zinc-900)",
                  "--epr-category-label-bg-color": "var(--color-zinc-900)",
                  "--epr-text-color": "var(--color-zinc-100)",
                  "--epr-highlight-color": "var(--color-accent)",
                  "--epr-hover-bg-color": "var(--color-zinc-800)",
                  "--epr-picker-border-color": "var(--color-zinc-800)",
                  "--epr-search-border-color": "var(--color-accent)",
                  "--epr-search-input-bg-color": "var(--color-zinc-950)",
                } as React.CSSProperties
              }
            />
          )}
          {shown && (
            <button type="button" onClick={() => save("")} className="btn w-full text-zinc-400">
              Remove emoji
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
