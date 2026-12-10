import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL as string,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
);

export type House = "gold" | "indigo";

export type Throne = {
  title?: string | null;
  expires_at?: string | null;
  photo_cap?: number | null;
  photos_used?: number;
  // Older clients and preview fixtures may omit the host controls.
  status?: "lobby" | "live" | "paused" | "ended";
  /** Bumped when a host hides an entry: refetch the feed. */
  feed_rev?: number;
  round_seconds?: number;
  round_clock_seconds?: number;
  jesters_enabled?: boolean;
  voice_enabled?: boolean;
  paused_at?: string | null;
  paused_remaining_ms?: number | null;
  game_started_at?: string;
  law: string;
  round_no: number;
  round_ends_at: string;
  crowned_at: string;
  champion_label: string;
  champion_score: number;
  champion_joke: string | null;
  champion_image_url: string | null;
  champion_player?: string | null;
  champion_name: string | null;
  champion_house: House | null;
  defences: number;
  gold_wins: number;
  indigo_wins: number;
};

export type Player = {
  id: string;
  name: string;
  house: House;
  created_at: string;
};

export type Round = {
  id: number;
  round_no: number;
  law: string;
  winner_house: House | null;
  winner_name: string | null;
  winner_label: string | null;
  winner_score: number | null;
  winner_image_url: string | null;
  ended_at: string;
  worst_label?: string | null;
  worst_score?: number | null;
  worst_name?: string | null;
  worst_joke?: string | null;
  winner_player?: string | null;
  decreed_law?: string | null;
  close_label?: string | null;
  close_name?: string | null;
  close_margin?: number | null;
};

export type Challenge = {
  id: number;
  player: string;
  law: string;
  label: string;
  score: number;
  joke: string | null;
  crowned: boolean;
  name: string | null;
  house: House | null;
  image_url: string | null;
  created_at: string;
  hidden?: boolean;
  round_no?: number | null;
  needed?: number | null;
};

/** Best judged object of a player, from rpc("my_court"). */
export type CourtBest = {
  score: number;
  label: string;
  image_url: string | null;
};

export type CourtStats = {
  entries: number;
  crowns: number;
  rounds_won: number;
  seconds_on_throne: number;
  best: CourtBest | null;
};

/** rpc("my_court", { p_room }): the caller's own stats, never another player's. */
export type MyCourt = {
  name: string;
  house: House | null;
  /** Current game in this room; rank is null until the player has an entry. */
  game: (CourtStats & { rank: number | null; players: number }) | null;
  all_time: CourtStats;
  house_wins: { gold: number; indigo: number };
};

export function effectiveScore(throne: Throne, nowMs: number): number {
  return Math.max(
    0,
    throne.champion_score -
      Math.floor((nowMs - Date.parse(throne.crowned_at)) / 1000),
  );
}

export type Verdict =
  | {
      kind: "verdict";
      law: string;
      roundNo: number;
      label: string;
      score: number;
      finalScore: number;
      name: string;
      house: House;
      joke: string;
      crowned: boolean;
      championScore: number;
      lawChanged: boolean;
    }
  | { kind: "rejected"; joke: string }
  | { kind: "closed" }
  | { kind: "roomFull" }
  | { kind: "dailyLimit"; retryAt: number }
  | { kind: "wrongRoom"; href: string | null }
  | { kind: "banned" }
  | { kind: "recess" }
  | { kind: "slow" };
