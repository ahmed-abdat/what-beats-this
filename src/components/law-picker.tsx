"use client";

import { Crown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { type Locale, lawName } from "@/lib/i18n";
import { buzz, sfx } from "@/lib/room";
import { type Player, type Round, supabase, type Throne } from "@/lib/supabase";

const LAWS = [
  "SOFTER",
  "SHINIER",
  "ROUNDER",
  "MORE COLORFUL",
  "SMALLER",
] as const;

const COPY = {
  en: {
    title: "You won the round",
    sub: "Decree the next law",
    note: "Everyone snaps by your rule",
    failed: "The decree didn’t go through. Pick again.",
  },
  fr: {
    title: "Tu as gagné la manche",
    sub: "Décrète la prochaine loi",
    note: "Tout le monde photographie selon ta règle",
    failed: "Le décret n’est pas passé. Choisis encore.",
  },
  ar: {
    title: "فزت بالجولة",
    sub: "اختر قانون الجولة القادمة",
    note: "الجميع يصوّر حسب قانونك",
    failed: "لم يُعتمد القانون. اختر مرة أخرى.",
  },
} as const;

/** Usurper's law: the last round's winner picks the next law during the first seconds of the round. */
export function LawPicker({
  throne,
  roomId = 1,
  rounds,
  me,
  locale,
  secondsLeft,
}: {
  roomId?: number;
  throne: Throne | null;
  rounds: Round[];
  me: Player | null;
  locale: Locale;
  secondsLeft: number;
}) {
  const [done, setDone] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const last = rounds[0];
  const open =
    !!throne &&
    !!me &&
    !!last &&
    last.round_no === throne.round_no - 1 &&
    last.winner_player === me.id &&
    !last.decreed_law &&
    !throne.champion_name &&
    secondsLeft > 34 &&
    done !== throne.round_no;
  if (!open || !throne) return null;
  const c = COPY[locale];

  const decree = async (law: string) => {
    setDone(throne.round_no);
    setFailed(false);
    sfx.gavel();
    buzz(40);
    const { error } = await supabase.rpc("decree_law", {
      p_law: law,
      p_room: roomId,
    });
    if (error) {
      setDone(null);
      setFailed(true);
    }
  };

  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      className="fixed inset-0 z-50 grid place-items-end bg-black/70 backdrop-blur-sm sm:place-items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="law-picker-title"
    >
      <div className="w-full max-w-md rounded-t-3xl bg-[#16130E] px-6 pt-7 pb-[max(24px,env(safe-area-inset-bottom))] text-[#F6EFE0] sm:rounded-3xl">
        <Crown className="size-8 text-[#E8B94A]" aria-hidden />
        <h2 id="law-picker-title" className="mt-3 text-2xl font-semibold">
          {c.title}
        </h2>
        <p className="mt-1 text-[#F6EFE0]/80">{c.sub}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {LAWS.filter((l) => l !== throne.law).map((l) => (
            <Button
              key={l}
              size="lg"
              variant="secondary"
              className="h-14 text-base font-semibold"
              onClick={() => decree(l)}
            >
              {lawName(l, locale)}
            </Button>
          ))}
        </div>
        {failed ? (
          <p role="alert" className="mt-4 text-sm text-[#F5A8AC]">
            {c.failed}
          </p>
        ) : null}
        <p className="mt-4 text-sm text-[#F6EFE0]/70">
          {c.note} · {Math.max(0, secondsLeft - 34)}s
        </p>
      </div>
    </div>
  );
}

const RECAP = {
  en: {
    decreed: "decrees",
    worst: "Most insulted",
    close: "Closest call",
    by: "short by",
    wins: "wins the round",
  },
  fr: {
    decreed: "décrète",
    worst: "Le plus moqué",
    close: "À un cheveu",
    by: "il manquait",
    wins: "gagne la manche",
  },
  ar: {
    decreed: "يسنّ قانونًا",
    worst: "الأكثر إهانة",
    close: "كاد ينجح",
    by: "ينقصه",
    wins: "يفوز بالجولة",
  },
} as const;

const HOUSE = {
  en: { gold: "House Gold", indigo: "House Indigo" },
  fr: { gold: "Maison Or", indigo: "Maison Indigo" },
  ar: { gold: "بيت الذهب", indigo: "بيت النيل" },
} as const;

/** First seconds of a new round: who won, the round awards, and the winner's decree, for everyone else. */
export function RoundRecap({
  throne,
  rounds,
  me,
  locale,
  secondsLeft,
}: {
  throne: Throne | null;
  rounds: Round[];
  me: Player | null;
  locale: Locale;
  secondsLeft: number;
}) {
  const last = rounds[0];
  if (!throne || !last || last.round_no !== throne.round_no - 1) return null;
  if (secondsLeft <= 36 || throne.champion_name) return null;
  const iAmWinner = !!me && last.winner_player === me.id && !last.decreed_law;
  if (iAmWinner) return null;
  const c = RECAP[locale];
  const hasAwards = last.worst_label || last.close_label;
  if (!last.winner_house && !last.decreed_law && !hasAwards) return null;
  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      className="pointer-events-none fixed inset-x-3 top-3 z-40 mx-auto max-w-xl rounded-2xl bg-[#16130E]/95 px-5 py-4 text-[#F6EFE0] shadow-2xl backdrop-blur"
    >
      {last.winner_house ? (
        <p
          className="text-lg font-semibold"
          style={{
            color: last.winner_house === "gold" ? "#E8B94A" : "#8F8FF0",
          }}
        >
          {HOUSE[locale][last.winner_house]} {c.wins}
        </p>
      ) : null}
      {last.decreed_law && last.winner_name ? (
        <p className="mt-1 text-base">
          <bdi>{last.winner_name}</bdi> {c.decreed}{" "}
          <b className="text-[#E8B94A]">{lawName(last.decreed_law, locale)}</b>
        </p>
      ) : null}
      {hasAwards ? (
        <div className="mt-2 grid gap-1 text-sm text-[#F6EFE0]/80">
          {last.worst_label ? (
            <p>
              {c.worst}: <bdi>{last.worst_label}</bdi> · {last.worst_score}
              {last.worst_name ? (
                <>
                  {" "}
                  · <bdi>{last.worst_name}</bdi>
                </>
              ) : null}
            </p>
          ) : null}
          {last.close_label ? (
            <p>
              {c.close}: <bdi>{last.close_label}</bdi> · {c.by}{" "}
              {last.close_margin}
              {last.close_name ? (
                <>
                  {" "}
                  · <bdi>{last.close_name}</bdi>
                </>
              ) : null}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
