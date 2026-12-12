import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/data";
import type { Profile } from "@/types";
import { fmtPts } from "@/lib/utils";

export default async function Leaderboard() {
  const supabase = createClient();
  const [{ user }, { data }] = await Promise.all([
    getViewer(),
    supabase
      .from("profiles")
      .select("id, username, points, wins, total_predictions")
      .order("points", { ascending: false })
      .order("wins", { ascending: false })
      .limit(100),
  ]);
  const rows = (data ?? []) as Pick<Profile, "id" | "username" | "points" | "wins" | "total_predictions">[];

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="marker mb-4 text-4xl">Leaderboard</h1>
      {rows.length === 0 ? (
        <p className="panel p-5 text-bone/70">No players yet. Be the first on the board.</p>
      ) : (
        <ol className="space-y-2">
          {rows.map((r, i) => (
            <li key={r.id} className={`panel flex items-center gap-3 p-3 ${r.id === user?.id ? "border-flip-yellow" : ""}`}>
              <span className={`marker w-10 text-center text-2xl ${i === 0 ? "text-flip-yellow" : "text-bone/60"}`}>{i + 1}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{r.username}{r.id === user?.id && <span className="text-flip-yellow"> (you)</span>}</span>
              <span className="text-sm text-bone/60">{r.wins}W · {r.total_predictions} picks</span>
              <span className="w-20 text-right font-bold text-flip-yellow">{fmtPts(r.points)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
