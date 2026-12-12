export type BattleStatus = "open" | "locked" | "settled" | "cancelled";
export type Side = "a" | "b";

export interface Battle {
  id: string;
  event_name: string;
  event_label: string | null;
  event_date: string;
  fighter_a: string;
  fighter_b: string;
  odds_a: number;
  odds_b: number;
  status: BattleStatus;
  winner: Side | null;
  image_url: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  username: string;
  points: number;
  wins: number;
  total_predictions: number;
  is_admin: boolean;
  created_at: string;
}

export interface Prediction {
  id: string;
  user_id: string;
  battle_id: string;
  pick: Side;
  stake: number;
  odds: number;
  status: "pending" | "won" | "lost" | "refunded";
  payout: number;
  created_at: string;
}

export type PredictionWithBattle = Prediction & { battles: Battle | null };
