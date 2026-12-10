// PROTOTYPE: ?state= previews so every variant can be judged in every state without playing.

import type { HallOfFameRow } from "@/components/hall-of-fame";
import type { Challenge, MyCourt, Round, Throne } from "@/lib/supabase";
import type { VariantProps } from "./contract";

export const PREVIEW_STATES = [
  "intro",
  "loading",
  "empty",
  "throne",
  "lobby",
  "privateLobby",
  "roomFull",
  "dailyLimit",
  "wrongRoom",
  "roomExpired",
  "unknownCode",
  "playerCap",
  "paused",
  "ended",
  "sending",
  "judging",
  "crowned",
  "short",
  "rejected",
  "recess",
  "slow",
  "closed",
  "banned",
  "buzzer",
  "profile",
  "profile-empty",
] as const;

const iso = (msAgo: number) => new Date(Date.now() - msAgo).toISOString();

const THRONE: Throne = {
  status: "live",
  round_clock_seconds: 45,
  voice_enabled: true,
  jesters_enabled: true,
  law: "SOFTER",
  round_no: 2,
  round_ends_at: new Date(Date.now() + 27_000).toISOString(),
  crowned_at: iso(9_000),
  champion_label: "White feather",
  champion_score: 74,
  champion_joke: "The court notes the quill's untidy fringe.",
  champion_image_url: "/proto-feather.jpg",
  champion_name: "Duke Pickle",
  champion_house: "gold",
  defences: 3,
  gold_wins: 1,
  indigo_wins: 0,
};

const FEED: Challenge[] = [
  [
    "Rubber duck",
    58,
    false,
    "Squeaks of ambition, not of softness.",
    "Baroness Teapot",
    "indigo",
  ],
  [
    "White feather",
    74,
    true,
    "The court notes the quill's untidy fringe.",
    "Duke Pickle",
    "gold",
  ],
  [
    "House key",
    3,
    false,
    "Sharp, cold, and frankly rude.",
    "Count Biscuit",
    "indigo",
  ],
  ["Wool beanie", 61, true, "Warm. Suspiciously warm.", "Lady Sprout", "gold"],
  [
    "Paperback novel",
    20,
    false,
    "Soft cover, hard truths.",
    "Sir Waffle",
    "indigo",
  ],
].map(([label, score, crowned, joke, name, house], i) => ({
  id: 100 - i,
  player: "p",
  law: "SOFTER",
  label: label as string,
  score: score as number,
  joke: joke as string,
  crowned: crowned as boolean,
  name: name as string,
  house: house as "gold" | "indigo",
  image_url: null,
  created_at: iso(i * 12_000),
}));

const ROUNDS: Round[] = [
  {
    id: 1,
    round_no: 1,
    law: "SHINIER",
    winner_house: "gold",
    winner_name: "Lady Sprout",
    winner_label: "Brass doorknob",
    winner_score: 71,
    winner_image_url: null,
    ended_at: iso(60_000),
  },
];

const RANKING: HallOfFameRow[] = [
  {
    name: "Duke Pickle",
    house: "gold",
    crowns: 2,
    best_score: 74,
    best_label: "White feather",
    tries: 2,
  },
  {
    name: "Lady Sprout",
    house: "gold",
    crowns: 1,
    best_score: 71,
    best_label: "Brass doorknob",
    tries: 2,
  },
  {
    name: "Baroness Teapot",
    house: "indigo",
    crowns: 0,
    best_score: 58,
    best_label: "Rubber duck",
    tries: 1,
  },
];

const COURT: MyCourt = {
  name: "Earl Noodle",
  house: "indigo",
  game: {
    entries: 9,
    crowns: 3,
    rounds_won: 1,
    seconds_on_throne: 134,
    best: { score: 88, label: "Cotton ball", image_url: "/proto-feather.jpg" },
    rank: 3,
    players: 14,
  },
  all_time: {
    entries: 31,
    crowns: 7,
    rounds_won: 2,
    seconds_on_throne: 4_210,
    best: { score: 91, label: "Lamb's wool slipper", image_url: null },
  },
  house_wins: { gold: 1, indigo: 2 },
};

const NO_STATS = {
  entries: 0,
  crowns: 0,
  rounds_won: 0,
  seconds_on_throne: 0,
  best: null,
};

export function mockProps(
  base: VariantProps,
  state: string,
  previewName: string | null,
): VariantProps {
  const p: VariantProps = {
    ...base,
    throne: THRONE,
    law:
      base.locale === "ar"
        ? "الأنعم"
        : base.locale === "fr"
          ? "PLUS DOUX"
          : "SOFTER",
    effective: 65,
    secondsLeft: 27,
    buzzer: false,
    me: {
      id: "me",
      name: previewName ?? "Earl Noodle",
      house: "indigo",
      created_at: iso(0),
    },
    feed: FEED,
    rounds: ROUNDS,
    previewRanking: RANKING,
    previewCourt: { ...COURT, name: previewName ?? COURT.name },
    roomIssue: null,
    roomExpired: false,
    canSnap: true,
    phase: "idle",
    verdict: null,
    preview: null,
    intro: false,
    dismissIntro: () => {},
  };
  const shot = "/proto-feather.jpg";
  switch (state) {
    case "intro":
      return { ...p, intro: previewName === null };
    case "loading":
      return {
        ...p,
        throne: null,
        law: "",
        feed: [],
        rounds: [],
        me: null,
        secondsLeft: null,
      };
    case "empty":
      return {
        ...p,
        throne: {
          ...THRONE,
          champion_label: "Nobody",
          champion_score: 0,
          champion_joke: null,
          champion_image_url: null,
          champion_name: null,
          champion_house: null,
          defences: 0,
        },
        effective: 0,
        secondsLeft: 44,
      };
    case "sending":
      return { ...p, phase: "judging", sending: true, preview: shot };
    case "judging":
      return { ...p, phase: "judging", preview: shot };
    case "crowned":
      return {
        ...p,
        phase: "result",
        preview: shot,
        verdict: {
          kind: "verdict",
          law: "SOFTER",
          roundNo: 2,
          label: "Cotton ball",
          score: 88,
          finalScore: 88,
          name: "Earl Noodle",
          house: "indigo",
          joke: "A cloud that signed a contract.",
          crowned: true,
          championScore: 65,
          lawChanged: false,
        },
      };
    case "short":
      return {
        ...p,
        phase: "result",
        preview: shot,
        verdict: {
          kind: "verdict",
          law: "SOFTER",
          roundNo: 2,
          label: "House brick",
          score: 2,
          finalScore: 2,
          name: "Earl Noodle",
          house: "indigo",
          joke: "The court has met pillows. This is not one.",
          crowned: false,
          championScore: 65,
          lawChanged: false,
        },
      };
    case "rejected":
      return {
        ...p,
        phase: "result",
        preview: shot,
        verdict: {
          kind: "rejected",
          joke: "The court judges objects, not citizens.",
        },
      };
    case "recess":
      return {
        ...p,
        phase: "result",
        preview: shot,
        verdict: { kind: "recess" },
      };
    case "slow":
      return {
        ...p,
        phase: "result",
        preview: shot,
        verdict: { kind: "slow" },
      };
    case "lobby":
      return {
        ...p,
        throne: { ...THRONE, status: state },
        secondsLeft: null,
        rounds: [],
        previewRanking: [],
      };
    case "privateLobby":
      return {
        ...p,
        roomCode: "C7K9HX",
        throne: { ...THRONE, status: "lobby", title: "Friday court" },
        secondsLeft: null,
        rounds: [],
        previewRanking: [],
      };
    case "roomFull":
    case "dailyLimit":
    case "playerCap":
      return { ...p, roomIssue: state, canSnap: false };
    case "wrongRoom":
      return {
        ...p,
        roomIssue: state,
        canSnap: false,
        verdict: { kind: state, href: "/" },
      };
    case "roomExpired":
      return {
        ...p,
        throne: { ...THRONE, status: "ended" },
        roomExpired: true,
        secondsLeft: null,
      };
    case "paused":
      return {
        ...p,
        throne: { ...THRONE, status: state, paused_remaining_ms: 27_000 },
      };
    case "ended":
      return { ...p, throne: { ...THRONE, status: state }, secondsLeft: null };
    case "closed":
    case "banned":
      return { ...p, phase: "result", verdict: { kind: state } };
    case "buzzer":
      return { ...p, secondsLeft: 0, buzzer: true };
    case "profile-empty":
      return {
        ...p,
        previewCourt: {
          name: previewName ?? COURT.name,
          house: "indigo",
          game: { ...NO_STATS, rank: null, players: 14 },
          all_time: NO_STATS,
          house_wins: { gold: 0, indigo: 0 },
        },
      };
    default:
      return p;
  }
}
