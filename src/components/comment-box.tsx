"use client";

import { useActionState, useState } from "react";
import { leaveComment } from "@/app/actions";
import { CardBat } from "./batman-decor";
import { CardParis } from "./paris-decor";
import { CardDate } from "./date-decor";
import { CardCat } from "./cat-decor";
import { CardDoom } from "./doom-decor";
import { CardVanity } from "./glam-decor";
import { CardBouquet } from "./bouquet-decor";
import { CardPoke } from "./pokemon-decor";
import { CardCinderella } from "./cinderella-decor";
import { CardCar, LiveryStripes } from "./bmw-decor";
import { CandyStripe } from "./christmas-decor";
import { Glow } from "./glow";
import { CheckIcon, MessageIcon } from "./icons";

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
    // Its own look, unlike the dark cards below: the accent color, with a soft glow.
    <form
      action={action}
      className="relative space-y-3 overflow-hidden rounded-3xl bg-accent p-4 text-zinc-950 shadow-[0_18px_50px_-20px_var(--color-accent)]"
    >
      <Glow sheen={false} />
      <CandyStripe />
      <LiveryStripes />
      <CardCar />
      <CardBat />
      <CardParis />
      <CardDate />
      <CardCat />
      <CardDoom />
      <CardVanity />
      <CardBouquet />
      <CardPoke />
      <CardCinderella />
      <input type="hidden" name="member" value={member} />
      {workout && <input type="hidden" name="workout" value={workout} />}
      <h2 className="relative flex items-center gap-2 text-lg font-black tracking-tight">
        <MessageIcon className="h-5 w-5" strokeWidth={2.5} />
        {workout ? "Comment on this workout" : `Leave ${memberName} a comment`}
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
        className="relative block min-h-12 w-full resize-none rounded-xl border border-zinc-950/15 bg-white/25 px-3 py-2.5 text-base text-zinc-950 outline-none placeholder:text-zinc-950/50 focus:border-zinc-950/40"
      />
      <div className="relative flex gap-2">
        <input
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          autoComplete="name"
          placeholder="Your name (optional)"
          aria-label="Your name"
          className="min-h-12 w-full rounded-xl border border-zinc-950/15 bg-white/25 px-3 text-base text-zinc-950 outline-none placeholder:text-zinc-950/50 focus:border-zinc-950/40"
        />
        <button
          className="h-12 shrink-0 rounded-xl bg-zinc-950 px-5 text-sm font-bold text-accent transition active:scale-95 disabled:opacity-60"
          disabled={pending}
        >
          {pending ? "Sending…" : "Send"}
        </button>
      </div>
      {sent && (
        <p className="relative flex items-center gap-1.5 text-sm font-semibold" role="status">
          <CheckIcon className="h-4 w-4" strokeWidth={3} /> Sent to {memberName}
        </p>
      )}
      {state?.error && <p className="relative text-sm font-semibold">{state.error}</p>}
    </form>
  );
}
