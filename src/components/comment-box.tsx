"use client";

import { useActionState, useState } from "react";
import { leaveComment } from "@/app/actions";
import { CheckIcon } from "./icons";

/**
 * For visitors: leave a comment for a member, on one of their workouts (`workout`) or on
 * their page. An optional name, the comment, Send. The member sees it in their Comments.
 * The fields are controlled so a failed send keeps what you wrote; a sent one clears the
 * comment and keeps your name.
 */
export function CommentBox({ member, workout, memberName }: { member: string; workout?: string; memberName: string }) {
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [state, action, pending] = useActionState(async (prev: Awaited<ReturnType<typeof leaveComment>>, fd: FormData) => {
    const result = await leaveComment(prev, fd);
    if (result?.message === "Sent") setBody("");
    return result;
  }, undefined);
  const sent = state?.message === "Sent" && !body;

  return (
    <form action={action} className="card space-y-3 p-4">
      <input type="hidden" name="member" value={member} />
      {workout && <input type="hidden" name="workout" value={workout} />}
      <h2 className="text-sm font-semibold text-zinc-300">
        {workout ? "Comment on this workout" : `Leave a comment for ${memberName}`}
      </h2>
      <textarea
        name="body"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        required
        maxLength={500}
        rows={3}
        placeholder={workout ? "Nice work!" : "Keep it up!"}
        aria-label="Comment"
        className="field resize-none"
      />
      <div className="flex gap-2">
        <input
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          autoComplete="name"
          placeholder="Your name (optional)"
          aria-label="Your name"
          className="field"
        />
        <button className="btn-primary h-12 shrink-0 px-5" disabled={pending}>
          {pending ? "Sending…" : "Send"}
        </button>
      </div>
      {sent && (
        <p className="flex items-center gap-1.5 text-sm text-accent" role="status">
          <CheckIcon className="h-4 w-4" strokeWidth={3} /> Sent to {memberName}
        </p>
      )}
      {state?.error && <p className="text-sm text-amber-400">{state.error}</p>}
    </form>
  );
}
