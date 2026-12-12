import Link from "next/link";
import type { Battle, Side } from "@/types";
import { eventLine, statusLabel } from "@/lib/utils";

function Fighter({ b, side }: { b: Battle; side: Side }) {
  const name = side === "a" ? b.fighter_a : b.fighter_b;
  const odds = side === "a" ? b.odds_a : b.odds_b;
  const lost = b.status === "settled" && b.winner !== side;
  const won = b.status === "settled" && b.winner === side;
  return (
    <div className={`min-w-0 text-center ${lost ? "opacity-40" : ""}`}>
      <div className="marker break-words text-3xl text-bone sm:text-5xl">{name}</div>
      <div className="marker mt-1 text-2xl text-bone sm:text-4xl">{odds.toFixed(2)}</div>
      {won && <div className="mt-1 inline-block rounded bg-flip-yellow px-2 text-xs font-bold uppercase text-ink">Winner</div>}
    </div>
  );
}

export default function BattleCard({ battle: b }: { battle: Battle }) {
  const badge =
    b.status === "open" ? "bg-moss text-white" : b.status === "locked" ? "bg-flip-yellow text-ink" : "bg-white/15 text-bone";
  return (
    <Link href={`/battles/${b.id}`} className="block overflow-hidden rounded-lg border border-white/10 bg-black/60 transition hover:border-flip-yellow/60">
      <div className="flex items-center justify-between px-4 pt-3 text-sm">
        <span className="font-semibold text-flip-yellow">{b.event_name}</span>
        <span className={`rounded px-2 py-0.5 text-xs font-bold uppercase ${badge}`}>{statusLabel[b.status]}</span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-6">
        <Fighter b={b} side="a" />
        <span className="marker text-xl text-bone/70 sm:text-3xl">VS</span>
        <Fighter b={b} side="b" />
      </div>
      <div className="torn bg-olive px-4 pb-3 pt-5 text-center text-xs tracking-[.2em] text-bone/90">{eventLine(b)}</div>
    </Link>
  );
}
