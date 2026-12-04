/**
 * Classes for the exercise pickers (Add exercise, Swap, Superset): a sheet that slides up from
 * the bottom on phones (with a grab bar), a centered card on wider screens. The body is a
 * column whose list scrolls.
 */
export const PICKER_SHEET =
  "picker-sheet mx-auto mt-auto mb-0 h-[90dvh] max-h-[90dvh] w-full max-w-full overflow-hidden rounded-t-3xl border border-b-0 border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm sm:m-auto sm:h-auto sm:max-h-[85dvh] sm:w-[calc(100%-2rem)] sm:max-w-sm sm:rounded-3xl sm:border-b";

export const PICKER_SHEET_BODY =
  "flex h-full max-h-[90dvh] flex-col px-5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] before:mx-auto before:mb-3 before:block before:h-1 before:w-10 before:shrink-0 before:rounded-full before:bg-zinc-700 before:content-[''] sm:max-h-[85dvh] sm:p-5 sm:before:hidden";
