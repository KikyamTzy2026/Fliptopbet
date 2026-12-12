import { notFound } from "next/navigation";
import PredictForm from "@/components/PredictForm";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/data";
import type { Battle, Prediction } from "@/types";
import { eventLine, fmtPts } from "@/lib/utils";

interface Stat { pick: "a" | "b"; total: number; staked: number }

export default async function BattlePage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data } = await supabase.from("battles").select("*").eq("id", params.id).maybeSingle();
  if (!data) notFound();
  const battle = data as Battle;

  const { user, profile } = await getViewer();
  const [{ data: statsData }, existingRes] = await Promise.all([
    supabase.rpc("battle_stats", { p_battle: battle.id }),
    user
      ? supabase.from("predictions").select("*").eq("user_id", user.id).eq("battle_id", battle.id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const stats = (statsData ?? []) as Stat[];
  const countA = Number(stats.find((s) => s.pick === "a")?.total ?? 0);
  const countB = Number(stats.find((s) => s.pick === "b")?.total ?? 0);
  const total = countA + countB;
  const pctA = total ? Math.round((countA / total) * 100) : 50;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      {battle.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={battle.image_url} alt={`${battle.fighter_a} vs ${battle.fighter_b}, ${battle.event_name}`} className="w-full rounded-lg border border-white/10" />
      )}

      <div className="panel overflow-hidden">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-6 text-center">
          <div className={battle.winner === "b" ? "opacity-40" : ""}>
            <div className="marker break-words text-4xl">{battle.fighter_a}</div>
            <div className="marker text-3xl">{battle.odds_a.toFixed(2)}</div>
          </div>
          <span className="marker text-2xl text-bone/70">VS</span>
          <div className={battle.winner === "a" ? "opacity-40" : ""}>
            <div className="marker break-words text-4xl">{battle.fighter_b}</div>
            <div className="marker text-3xl">{battle.odds_b.toFixed(2)}</div>
          </div>
        </div>
        <div className="torn bg-olive px-4 pb-3 pt-5 text-center text-xs tracking-[.2em]">{eventLine(battle)}</div>
      </div>

      {battle.status === "settled" && battle.winner && (
        <p className="panel p-4 text-center text-lg">
          Winner: <b className="text-flip-yellow">{battle.winner === "a" ? battle.fighter_a : battle.fighter_b}</b>
        </p>
      )}
      {battle.status === "cancelled" && <p className="panel p-4 text-center">This battle was cancelled. All stakes were refunded.</p>}

      <section className="panel p-4">
        <h3 className="mb-2 text-sm text-bone/70">The crowd ({fmtPts(total)} {total === 1 ? "prediction" : "predictions"})</h3>
        <div className="flex h-3 overflow-hidden rounded bg-white/10" role="img" aria-label={`${battle.fighter_a} ${pctA}%, ${battle.fighter_b} ${100 - pctA}%`}>
          <div className="bg-flip-red" style={{ width: `${pctA}%` }} />
          <div className="bg-moss" style={{ width: `${100 - pctA}%` }} />
        </div>
        <div className="mt-1 flex justify-between text-sm">
          <span>{battle.fighter_a} {pctA}%</span>
          <span>{battle.fighter_b} {100 - pctA}%</span>
        </div>
      </section>

      <PredictForm
        battle={battle}
        existing={(existingRes.data as Prediction | null) ?? null}
        loggedIn={!!user}
        balance={profile?.points ?? 0}
      />
    </div>
  );
}
