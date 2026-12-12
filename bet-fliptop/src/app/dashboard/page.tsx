import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/data";
import type { PredictionWithBattle } from "@/types";
import { fighterName, fmtPts } from "@/lib/utils";

export default async function Dashboard() {
  const { user, profile } = await getViewer();
  if (!user || !profile) redirect("/login?next=/dashboard");

  const supabase = createClient();
  const [{ data }, { count }] = await Promise.all([
    supabase.from("predictions").select("*, battles(*)").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("profiles").select("id", { count: "exact", head: true }).gt("points", profile.points),
  ]);
  const preds = (data ?? []) as PredictionWithBattle[];
  const settled = preds.filter((p) => p.status === "won" || p.status === "lost");
  const rate = settled.length ? Math.round((settled.filter((p) => p.status === "won").length / settled.length) * 100) : null;
  const rank = (count ?? 0) + 1;

  const stats = [
    { label: "Points", value: fmtPts(profile.points) },
    { label: "Rank", value: `#${rank}` },
    { label: "Wins", value: String(profile.wins) },
    { label: "Win rate", value: rate === null ? "—" : `${rate}%` },
  ];

  return (
    <div className="space-y-6">
      <h1 className="marker text-4xl">{profile.username}</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="panel p-4 text-center">
            <div className="marker text-3xl text-flip-yellow">{s.value}</div>
            <div className="text-sm text-bone/70">{s.label}</div>
          </div>
        ))}
      </div>

      <section>
        <h2 className="marker mb-3 text-2xl">My predictions</h2>
        {preds.length === 0 ? (
          <div className="panel p-5 text-center">
            <p className="mb-3 text-bone/75">You haven’t made a prediction yet.</p>
            <Link href="/" className="btn-red">Pick a battle</Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {preds.map((p) => (
              <li key={p.id}>
                <Link href={`/battles/${p.battle_id}`} className="panel flex items-center justify-between gap-3 p-4 hover:border-flip-yellow/60">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">
                      {p.battles ? `${p.battles.fighter_a} vs ${p.battles.fighter_b}` : "Battle"}
                    </div>
                    <div className="text-sm text-bone/70">
                      {p.battles ? fighterName(p.battles, p.pick) : p.pick.toUpperCase()} · {fmtPts(p.stake)} pts @ {p.odds.toFixed(2)}x
                    </div>
                  </div>
                  <div className={`shrink-0 text-right font-bold ${p.status === "won" ? "text-green-400" : p.status === "lost" ? "text-red-400" : "text-flip-yellow"}`}>
                    {p.status === "won" && `+${fmtPts(p.payout)}`}
                    {p.status === "lost" && `−${fmtPts(p.stake)}`}
                    {p.status === "refunded" && "Refunded"}
                    {p.status === "pending" && "Pending"}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
