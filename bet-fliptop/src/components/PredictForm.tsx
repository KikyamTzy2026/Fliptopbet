"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Battle, Prediction, Side } from "@/types";
import { fighterName, fmtPts, oddsFor } from "@/lib/utils";

interface Props {
  battle: Battle;
  existing: Prediction | null;
  loggedIn: boolean;
  balance: number;
}

export default function PredictForm({ battle, existing, loggedIn, balance }: Props) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [pick, setPick] = useState<Side | null>(null);
  const [stake, setStake] = useState(100);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (existing) {
    const label = { pending: "Pending", won: "Won", lost: "Lost", refunded: "Refunded" }[existing.status];
    return (
      <div className="panel space-y-1 p-4">
        <h3 className="marker text-2xl text-flip-yellow">Your prediction</h3>
        <p>
          You picked <b>{fighterName(battle, existing.pick)}</b> for {fmtPts(existing.stake)} pts at {existing.odds.toFixed(2)}x.
        </p>
        <p className="text-bone/80">
          Status: <b>{label}</b>
          {existing.status === "pending" && <> · Potential return {fmtPts(Math.floor(existing.stake * existing.odds))} pts</>}
          {existing.status === "won" && <> · +{fmtPts(existing.payout)} pts</>}
          {existing.status === "refunded" && <> · {fmtPts(existing.payout)} pts returned</>}
        </p>
      </div>
    );
  }

  if (battle.status !== "open") {
    return <p className="panel p-4 text-bone/75">Predictions are closed for this battle.</p>;
  }

  if (!loggedIn) {
    return (
      <div className="panel p-4 text-center">
        <p className="mb-3 text-bone/80">Log in to lock in your pick.</p>
        <div className="flex justify-center gap-3">
          <Link href={`/login?next=/battles/${battle.id}`} className="btn-ghost">Log in</Link>
          <Link href="/register" className="btn-red">Join free</Link>
        </div>
      </div>
    );
  }

  const valid = pick !== null && Number.isInteger(stake) && stake >= 10 && stake <= balance;
  const potential = pick ? Math.floor(stake * oddsFor(battle, pick)) : 0;

  async function submit() {
    if (!pick || !valid) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.rpc("place_prediction", { p_battle: battle.id, p_pick: pick, p_stake: stake });
    setBusy(false);
    if (error) return setError(error.message);
    router.refresh();
  }

  return (
    <div className="panel space-y-4 p-4">
      <h3 className="marker text-2xl text-flip-yellow">Who wins?</h3>
      <div className="grid grid-cols-2 gap-3">
        {(["a", "b"] as Side[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setPick(s)}
            aria-pressed={pick === s}
            className={`rounded-md border-2 p-3 text-center transition ${pick === s ? "border-flip-yellow bg-flip-yellow/10" : "border-white/15 hover:border-white/40"}`}
          >
            <span className="marker block break-words text-2xl">{fighterName(battle, s)}</span>
            <span className="text-bone/70">{oddsFor(battle, s).toFixed(2)}x</span>
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="stake" className="label">Stake (min 10 · you have {fmtPts(balance)} pts)</label>
        <input
          id="stake"
          type="number"
          inputMode="numeric"
          min={10}
          max={balance}
          step={1}
          value={Number.isNaN(stake) ? "" : stake}
          onChange={(e) => setStake(parseInt(e.target.value, 10))}
          className="input"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {[50, 100, 250, 500].filter((n) => n <= balance).map((n) => (
            <button key={n} type="button" onClick={() => setStake(n)} className="btn-ghost btn-sm">{n}</button>
          ))}
          <button type="button" onClick={() => setStake(balance)} className="btn-ghost btn-sm">Max</button>
        </div>
      </div>

      <p className="text-bone/80">
        {pick ? <>If {fighterName(battle, pick)} wins you get <b className="text-flip-yellow">{fmtPts(potential)} pts</b>.</> : "Pick a fighter to see your return."}
      </p>
      {error && <p role="alert" className="rounded bg-flip-red/20 p-2 text-red-300">{error}</p>}
      <button type="button" onClick={submit} disabled={!valid || busy} className="btn-red w-full">
        {busy ? "Locking in…" : "Lock in prediction"}
      </button>
      <p className="text-xs text-bone/50">Predictions can’t be changed once placed. Virtual points only.</p>
    </div>
  );
}
