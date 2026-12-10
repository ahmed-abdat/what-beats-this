// PROTOTYPE: shared contract for the ?variant= UI prototypes on "/". Throw away the losers.
import type { HallOfFameRow } from "@/components/hall-of-fame";
import type { Locale, Strings } from "@/lib/i18n";
import type {
  Challenge,
  MyCourt,
  Player,
  Round,
  Throne,
  Verdict,
} from "@/lib/supabase";

export type Phase = "idle" | "judging" | "result";

export type RoomIssue =
  | "roomFull"
  | "dailyLimit"
  | "wrongRoom"
  | "playerCap"
  | "unknownCode";

export type VariantProps = {
  roomId: number;
  roomCode: string | null;
  roomIssue: RoomIssue | null;
  roomExpired: boolean;
  status: NonNullable<Throne["status"]>;
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: Strings;
  rtl: boolean;
  /** Live throne row (null while loading: render a designed loading state, never a bare "…"). */
  throne: Throne | null;
  /** Translated law word, e.g. "SOFTER" / "الأنعم". */
  law: string;
  /** Champion score after melting (1 pt/s), live, recomputed every second. */
  effective: number;
  /** Seconds left in the round, frozen during recess. */
  secondsLeft: number | null;
  /** True for ~4 s after the round ends (buzzer moment). */
  buzzer: boolean;
  /** This player (nickname + house), null until joined. */
  me: Player | null;
  joinFailed: boolean;
  canSnap: boolean;
  retryJoin: () => void;
  saveName: (name: string) => Promise<void>;
  phase: Phase;
  verdict: Verdict | null;
  /** Object URL of the photo being judged / just judged. */
  preview: string | null;
  /** Latest verdicts from everyone, newest first (max 12). */
  feed: Challenge[];
  /** Last finished rounds, newest first (max 3). */
  rounds: Round[];
  /** Local ranking for a preview. Its presence disables live room requests. */
  previewRanking?: HallOfFameRow[];
  /** Fixture for the "My court" sheet; set together with previewRanking. */
  previewCourt?: MyCourt;
  /** First visit: show the intro (rules + your house/nickname reveal). */
  intro: boolean;
  dismissIntro: () => void;
  /** True while the picked photo is still uploading (phase "judging"). */
  sending?: boolean;
  /** Opens the camera (file input with capture). */
  snap: () => void;
  /** Opens the photo gallery (file input without capture). */
  pick: () => void;
  /** Back to idle after a verdict. */
  reset: () => void;
};
