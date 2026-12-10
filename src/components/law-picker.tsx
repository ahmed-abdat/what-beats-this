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
  },
  fr: {
    title: "Tu as gagné la manche",
    sub: "Décrète la prochaine loi",
    note: "Tout le monde suit ta règle",
  },
  ar: {
    title: "فزت بالجولة",
    sub: "اختر قانون الجولة القادمة",
    note: "الجميع سيصوّر حسب قانونك",
  },
} as const;

/** Usurper's law: the last round's winner picks the next law during the first seconds of the round. */
export function LawPicker({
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
  const [done, setDone] = useState<number | null>(null);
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
    sfx.gavel();
    buzz(40);
    await supabase.rpc("decree_law", { p_law: law });
  };

  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      className="fixed inset-0 z-50 grid place-items-end bg-black/70 backdrop-blur-sm sm:place-items-center"
    >
      <div className="w-full max-w-md rounded-t-3xl bg-[#16130E] px-6 pt-7 pb-[max(24px,env(safe-area-inset-bottom))] text-[#F6EFE0] sm:rounded-3xl">
        <Crown className="size-8 text-[#E8B94A]" aria-hidden />
        <h2 className="mt-3 text-2xl font-semibold">{c.title}</h2>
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
        <p className="mt-4 text-sm text-[#F6EFE0]/70">
          {c.note} · {Math.max(0, secondsLeft - 34)}s
        </p>
      </div>
    </div>
  );
}
