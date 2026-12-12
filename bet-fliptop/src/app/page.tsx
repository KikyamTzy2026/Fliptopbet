import Link from "next/link";
import BattleCard from "@/components/BattleCard";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/data";
import type { Battle } from "@/types";

export default async function Home() {
  const supabase = createClient();
  const [{ user }, { data }] = await Promise.all([
    getViewer(),
    supabase.from("battles").select("*").order("event_date", { ascending: true }),
  ]);
  const battles = (data ?? []) as Battle[];
  const upcoming = battles.filter((b) => b.status === "open" || b.status === "locked");
  const finished = battles.filter((b) => b.status === "settled" || b.status === "cancelled").reverse();

  return (
    <div className="space-y-10">
      <section className="pt-2 text-center">
        <h1 className="marker text-5xl text-bone sm:text-7xl">Call the winner.<br />Stack the points.</h1>
        <p className="mx-auto mt-4 max-w-md text-bone/75">
          Pick who takes the next FlipTop battle. Every player starts with 1,000 virtual points. No real money.
        </p>
        {!user && (
          <div className="mt-5 flex justify-center gap-3">
            <Link href="/register" className="btn-red">Start with 1,000 pts</Link>
            <Link href="/leaderboard" className="btn-ghost">See the board</Link>
          </div>
        )}
      </section>

      <section>
        <h2 className="marker mb-3 text-3xl text-flip-yellow">Upcoming battles</h2>
        {upcoming.length === 0 ? (
          <p className="panel p-5 text-bone/70">No battles are open right now. Check back when the next card drops.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {upcoming.map((b) => <BattleCard key={b.id} battle={b} />)}
          </div>
        )}
      </section>

      {finished.length > 0 && (
        <section>
          <h2 className="marker mb-3 text-3xl text-bone/80">Results</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {finished.map((b) => <BattleCard key={b.id} battle={b} />)}
          </div>
        </section>
      )}
    </div>
  );
}
