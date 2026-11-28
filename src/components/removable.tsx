"use client";

import { createContext, useContext, useOptimistic } from "react";

const RemoveContext = createContext<(() => void) | null>(null);

/**
 * Wraps something that can be deleted (a workout card, an exercise, a set…). A
 * <RemoveForm> inside it hides it the moment the delete is confirmed, instead of
 * waiting for the server. If the delete fails it comes back when the action ends.
 */
export function Removable({ children }: { children: React.ReactNode }) {
  const [removed, setRemoved] = useOptimistic(false);
  if (removed) return null;
  return (
    <RemoveContext value={() => setRemoved(true)}>{children}</RemoveContext>
  );
}

/** Hides the enclosing <Removable> right away; call it inside an action or transition. */
export function useRemove() {
  return useContext(RemoveContext);
}

/** A delete form: its action first hides the enclosing <Removable>, then runs `action`. */
export function RemoveForm({
  action,
  className,
  children,
}: {
  action: (formData: FormData) => void | Promise<void>;
  className?: string;
  children: React.ReactNode;
}) {
  const remove = useRemove();
  return (
    <form
      className={className}
      action={async (formData) => {
        remove?.();
        await action(formData);
      }}
    >
      {children}
    </form>
  );
}
