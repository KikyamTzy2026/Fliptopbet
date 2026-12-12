"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Battle, Profile } from "@/types";
import { statusLabel, fmtPts } from "@/lib/utils";

interface Props {
  battles: Battle[];
  users: Profile[];
  predictionCounts: Record<string, number>;
  currentUserId: string;
}

type Result = PromiseLike<{ error: { message: string } | null }>;

export default function AdminPanel({ battles, users, predictionCounts, currentUserId }: Props) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function run(label: string, fn: () => Result) {
    setBusy(true);
    setMsg(null);
    const { error } = await fn();
    setBusy(false);
    if (error) setMsg({ ok: false, text: error.message });
    else {
      setMsg({ ok: true, text: `${label} done.` });
      router.refresh();
    }
  }

  async function createBattle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const oddsA = Number(fd.get("odds_a"));
    const oddsB = Number(fd.get("odds_b"));
    const date = new Date(String(fd.get("event_date")));
    if (Number.isNaN(date.getTime())) return setMsg({ ok: false, text: "Pick a valid event date." });
    if (!(oddsA > 1 && oddsA <= 99 && oddsB > 1 && oddsB <= 99)) return setMsg({ ok: false, text: "Odds must be between 1.01 and 99." });
    const image = String(fd.get("image_url") ?? "").trim();
    const label = String(fd.get("event_label") ?? "").trim();
    await run("Battle created", () =>
      supabase.from("battles").insert({
        event_name: String(fd.get("event_name")).trim(),
        event_label: label || null,
        event_date: date.toISOString(),
        fighter_a: String(fd.get("fighter_a")).trim(),
        fighter_b: String(fd.get("fighter_b")).trim(),
        odds_a: oddsA,
        odds_b: oddsB,
        image_url: image || null,
        status: "open",
      })
    );
    form.reset();
  }

  function confirmThen(text: string, fn: () => void) {
    if (window.confirm(text)) fn();
  }

  return (
    <div className="space-y-10">
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`rounded p-3 ${msg.ok ? "bg-moss/30 text-green-200" : "bg-flip-red/20 text-red-300"}`}>
          {msg.text}
        </p>
      )}

      <section>
        <h2 className="marker mb-3 text-3xl text-flip-yellow">New battle</h2>
        <form onSubmit={createBattle} className="panel grid gap-3 p-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="fighter_a">Fighter A</label><input id="fighter_a" name="fighter_a" className="input" required /></div>
          <div><label className="label" htmlFor="fighter_b">Fighter B</label><input id="fighter_b" name="fighter_b" className="input" required /></div>
          <div><label className="label" htmlFor="odds_a">Odds A (e.g. 1.60)</label><input id="odds_a" name="odds_a" type="number" step="0.01" min="1.01" max="99" className="input" required /></div>
          <div><label className="label" htmlFor="odds_b">Odds B (e.g. 2.00)</label><input id="odds_b" name="odds_b" type="number" step="0.01" min="1.01" max="99" className="input" required /></div>
          <div><label className="label" htmlFor="event_name">Event name</label><input id="event_name" name="event_name" className="input" placeholder="Ahon 17" required /></div>
          <div><label className="label" htmlFor="event_date">Event date and time</label><input id="event_date" name="event_date" type="datetime-local" className="input" required /></div>
          <div><label className="label" htmlFor="event_label">Date line on poster (optional)</label><input id="event_label" name="event_label" className="input" placeholder="Ahon 17, December 19 - 20, 2026" /></div>
          <div><label className="label" htmlFor="image_url">Poster image URL (optional)</label><input id="image_url" name="image_url" className="input" placeholder="https://… or /poster.jpg" /></div>
          <button type="submit" disabled={busy} className="btn-red sm:col-span-2">Create battle</button>
        </form>
      </section>

      <section>
        <h2 className="marker mb-3 text-3xl text-flip-yellow">Battles</h2>
        {battles.length === 0 && <p className="panel p-4 text-bone/70">No battles yet. Create the first one above.</p>}
        <ul className="space-y-3">
          {battles.map((b) => {
            const closed = b.status === "settled" || b.status === "cancelled";
            const count = predictionCounts[b.id] ?? 0;
            return (
              <li key={b.id} className="panel space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold">{b.fighter_a} ({b.odds_a.toFixed(2)}) vs {b.fighter_b} ({b.odds_b.toFixed(2)})</div>
                    <div className="text-sm text-bone/70">{b.event_name} · {count} {count === 1 ? "prediction" : "predictions"}</div>
                  </div>
                  <span className="rounded bg-white/10 px-2 py-0.5 text-xs font-bold uppercase">{statusLabel[b.status]}</span>
                </div>
                {!closed && (
                  <div className="flex flex-wrap gap-2">
                    {b.status === "open" ? (
                      <button disabled={busy} className="btn-ghost btn-sm" onClick={() => run("Locked", () => supabase.from("battles").update({ status: "locked" }).eq("id", b.id))}>Lock predictions</button>
                    ) : (
                      <button disabled={busy} className="btn-ghost btn-sm" onClick={() => run("Reopened", () => supabase.from("battles").update({ status: "open" }).eq("id", b.id))}>Reopen</button>
                    )}
                    <button disabled={busy} className="btn-yellow btn-sm" onClick={() => confirmThen(`Declare ${b.fighter_a} the winner and pay out? This cannot be undone.`, () => run("Settled", () => supabase.rpc("settle_battle", { p_battle: b.id, p_winner: "a" })))}>{b.fighter_a} won</button>
                    <button disabled={busy} className="btn-yellow btn-sm" onClick={() => confirmThen(`Declare ${b.fighter_b} the winner and pay out? This cannot be undone.`, () => run("Settled", () => supabase.rpc("settle_battle", { p_battle: b.id, p_winner: "b" })))}>{b.fighter_b} won</button>
                    <button disabled={busy} className="btn-ghost btn-sm" onClick={() => confirmThen("Cancel this battle and refund every stake?", () => run("Cancelled", () => supabase.rpc("cancel_battle", { p_battle: b.id })))}>Cancel &amp; refund</button>
                  </div>
                )}
                {count === 0 && (
                  <button disabled={busy} className="btn-ghost btn-sm text-red-300" onClick={() => confirmThen("Delete this battle?", () => run("Deleted", () => supabase.from("battles").delete().eq("id", b.id)))}>Delete</button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="marker mb-3 text-3xl text-flip-yellow">Players</h2>
        <ul className="space-y-2">
          {users.map((u) => (
            <li key={u.id} className="panel flex flex-wrap items-center gap-2 p-3">
              <span className="min-w-0 flex-1 truncate font-semibold">{u.username}{u.is_admin && <span className="text-flip-yellow"> · admin</span>}</span>
              <span className="text-sm text-bone/70">{fmtPts(u.points)} pts</span>
              <button disabled={busy} className="btn-ghost btn-sm" onClick={() => {
                const v = window.prompt(`Add or remove points for ${u.username} (e.g. 500 or -200)`);
                if (v === null) return;
                const n = parseInt(v, 10);
                if (!Number.isInteger(n) || n === 0) return setMsg({ ok: false, text: "Enter a whole number." });
                run("Points updated", () => supabase.rpc("admin_grant_points", { p_user: u.id, p_amount: n }));
              }}>Adjust pts</button>
              {u.id !== currentUserId && (
                <button disabled={busy} className="btn-ghost btn-sm" onClick={() => confirmThen(`${u.is_admin ? "Remove" : "Grant"} admin access for ${u.username}?`, () => run("Role updated", () => supabase.rpc("admin_set_admin", { p_user: u.id, p_value: !u.is_admin })))}>
                  {u.is_admin ? "Remove admin" : "Make admin"}
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
