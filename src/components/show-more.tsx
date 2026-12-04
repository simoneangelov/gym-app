"use client";

import { Children, useState } from "react";

/**
 * A list that shows its first `initial` items, with a More button under it that shows `step`
 * more each tap (until there are no more).
 */
export function ShowMore({
  children,
  initial = 3,
  step = 10,
}: {
  children: React.ReactNode;
  initial?: number;
  step?: number;
}) {
  const items = Children.toArray(children);
  const [shown, setShown] = useState(initial);
  return (
    <>
      {items.slice(0, shown)}
      {items.length > shown && (
        <button
          type="button"
          onClick={() => setShown(shown + step)}
          className="btn-ghost h-11 w-full text-sm font-semibold text-zinc-300"
        >
          More
        </button>
      )}
    </>
  );
}
