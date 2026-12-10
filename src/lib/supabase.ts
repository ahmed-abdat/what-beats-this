import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL as string,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
);

export type Throne = {
  law: string;
  champion_label: string;
  champion_score: number;
  champion_joke: string | null;
  champion_image_url: string | null;
  defences: number;
};

export type Verdict =
  | {
      kind: "verdict";
      law: string;
      label: string;
      score: number;
      joke: string;
      crowned: boolean;
      championScore: number;
      lawChanged: boolean;
    }
  | { kind: "rejected"; joke: string }
  | { kind: "recess" }
  | { kind: "slow" };
