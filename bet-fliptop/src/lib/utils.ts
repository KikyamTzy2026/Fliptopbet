import type { Battle, BattleStatus, Side } from "@/types";

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  });
}

export function eventLine(b: Battle) {
  return (b.event_label ?? `${b.event_name}, ${fmtDate(b.event_date)}`).toUpperCase();
}

export function fighterName(b: Battle, side: Side) {
  return side === "a" ? b.fighter_a : b.fighter_b;
}

export function oddsFor(b: Battle, side: Side) {
  return side === "a" ? b.odds_a : b.odds_b;
}

export const statusLabel: Record<BattleStatus, string> = {
  open: "Open",
  locked: "Locked",
  settled: "Final",
  cancelled: "Cancelled",
};

export function safeNext(next?: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export function fmtPts(n: number) {
  return n.toLocaleString("en-US");
}
