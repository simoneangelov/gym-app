import Link from "next/link";
import { redirect } from "next/navigation";
import { deleteComment, markCommentsSeen } from "@/app/actions";
import { ChevronDownIcon, ChevronLeftIcon, TrashIcon } from "@/components/icons";
import { SetupNotice } from "@/components/setup-notice";
import { SubmitButton } from "@/components/submit-button";
import { formatDate } from "@/lib/format";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getViewer } from "@/lib/supabase/server";

// The signed-in user's own data, read per request.
export const instant = false;

type CommentRow = {
  id: string;
  author_name: string | null;
  body: string;
  created_at: string;
  seen_at: string | null;
  workout_id: string | null;
  workouts: { name: string; performed_on: string } | null;
};

/**
 * Comments visitors left you (from Settings → Visitors, or History's "new comments" pill),
 * newest first. New ones stand
 * out with a dot; Mark as seen on each, or Mark all as seen. Each can be deleted, and one on
 * a workout links to it.
 */
export default async function CommentsPage() {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { supabase, userId } = await getViewer();
  if (!userId) redirect("/");

  const { data } = await supabase
    .from("visitor_comments")
    .select("id, author_name, body, created_at, seen_at, workout_id, workouts(name, performed_on)")
    .order("created_at", { ascending: false })
    .limit(200)
    .returns<CommentRow[]>();
  const comments = data ?? [];
  const unread = comments.filter((c) => !c.seen_at).length;

  return (
    <div className="space-y-4">
      <Link
        href="/settings"
        className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-xl pr-3 pl-1 text-sm text-zinc-400 hover:text-zinc-200 active:bg-zinc-900"
      >
        <ChevronLeftIcon className="h-5 w-5" /> Settings
      </Link>
      <div className="flex items-end justify-between gap-3 px-1">
        <h1 className="text-3xl font-black tracking-tight">Comments</h1>
        {unread > 0 && (
          <form action={markCommentsSeen}>
            <SubmitButton className="min-h-10 rounded-full px-3 text-sm font-semibold text-accent hover:bg-accent/10" pendingText="Marking…">
              Mark all as seen
            </SubmitButton>
          </form>
        )}
      </div>

      {comments.length === 0 && <p className="card p-6 text-center text-zinc-400">No comments yet.</p>}

      <ul className="space-y-2">
        {comments.map((c) => (
          <li
            key={c.id}
            className={`card space-y-2 p-4 ${c.seen_at ? "" : "wc-solid border-accent/50 bg-accent/8"}`}
          >
            {/* The date (with a dot when it's new) and delete. */}
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm text-zinc-500">
                {!c.seen_at && <span aria-label="New" className="h-2 w-2 shrink-0 rounded-full bg-accent" />}
                {formatDate(c.created_at.slice(0, 10))}
              </p>
              <form action={deleteComment} className="-my-2 -mr-2">
                <input type="hidden" name="id" value={c.id} />
                <SubmitButton
                  className="grid h-9 w-9 place-items-center rounded-full text-zinc-500 transition hover:bg-zinc-800 hover:text-red-400"
                  confirmText="Delete this comment?"
                  aria-label="Delete comment"
                >
                  <TrashIcon className="h-4 w-4" />
                </SubmitButton>
              </form>
            </div>
            {/* The message, signed with the visitor's name when they gave one. */}
            <p className="whitespace-pre-wrap text-base">{c.body}</p>
            {c.author_name && <p className="text-sm text-zinc-400">— {c.author_name}</p>}
            {/* The workout it's on (if any) and Mark as seen (while new). */}
            {(c.workout_id || !c.seen_at) && (
              <div className="flex items-center justify-between gap-3">
                {c.workouts && c.workout_id ? (
                  <Link
                    href={`/workouts/${c.workout_id}`}
                    className="inline-flex min-h-9 items-center gap-0.5 text-xs font-semibold text-zinc-400 hover:text-zinc-100"
                  >
                    {c.workouts.name} · {formatDate(c.workouts.performed_on)}
                    <ChevronDownIcon className="h-4 w-4 -rotate-90" />
                  </Link>
                ) : (
                  <span />
                )}
                {!c.seen_at && (
                  <form action={markCommentsSeen}>
                    <input type="hidden" name="id" value={c.id} />
                    <SubmitButton className="min-h-9 rounded-full border border-zinc-700 px-3 text-xs font-semibold hover:border-zinc-500">
                      Mark as seen
                    </SubmitButton>
                  </form>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
