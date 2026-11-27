"use client";

import { useEffect, useState } from "react";
import { formatElapsed } from "@/lib/live";

/** Ticking time since `since` (an ISO timestamp). Blank on the server, so it can't mismatch. */
export function LiveTimer({ since, className = "" }: { since: string; className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className={`tabular-nums ${className}`} suppressHydrationWarning>
      {now === null ? " " : formatElapsed(now - Date.parse(since))}
    </span>
  );
}
