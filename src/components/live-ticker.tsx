"use client";

import { Crown, Gavel, ShieldX } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { type House, supabase } from "@/lib/supabase";

type Event = {
  id: number;
  kind: "verdict" | "rejected";
  label: string | null;
  score: number | null;
  joke: string;
  name: string | null;
  house: House | null;
  crowned: boolean;
};

const COPY = {
  en: { objection: "Objection", crowned: "takes the throne", tried: "tried" },
  fr: { objection: "Objection", crowned: "prend le trône", tried: "a tenté" },
  ar: { objection: "اعتراض", crowned: "ينتزع العرش", tried: "جرّب" },
} as const;

const HOUSE_COLOR: Record<House, string> = {
  gold: "#E8B94A",
  indigo: "#8F8FF0",
};

/** Phones see everyone else's verdicts live: a card slides in, the gavel strikes, it leaves after 4 s. */
export function LiveTicker({
  myName,
  locale,
}: {
  myName: string | null;
  locale: Locale;
}) {
  const [event, setEvent] = useState<Event | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduce = useReducedMotion();
  const me = useRef(myName);
  me.current = myName;

  useEffect(() => {
    const ch = supabase
      .channel("ticker")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "court_events" },
        ({ new: row }) => {
          const e = row as Event;
          if (e.kind !== "verdict" && e.kind !== "rejected") return;
          if (e.name && e.name === me.current) return; // your own verdict has its own screen
          setEvent(e);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => setEvent(null), 4200);
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const c = COPY[locale];
  const color =
    event?.kind === "rejected"
      ? "#C2405A"
      : event?.house
        ? HOUSE_COLOR[event.house]
        : "#E8B94A";
  const Icon =
    event?.kind === "rejected" ? ShieldX : event?.crowned ? Crown : Gavel;

  return (
    <div className="pointer-events-none fixed inset-x-3 top-[max(12px,env(safe-area-inset-top))] z-30 mx-auto max-w-md lg:hidden">
      <AnimatePresence>
        {event ? (
          <motion.div
            key={event.id}
            dir={locale === "ar" ? "rtl" : "ltr"}
            initial={
              reduce ? { opacity: 0 } : { opacity: 0, y: -24, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -16 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="flex items-start gap-3 rounded-2xl bg-[#16130E]/95 px-4 py-3 text-[#F6EFE0] shadow-[0_12px_40px_rgba(0,0,0,.55)] backdrop-blur"
          >
            <motion.span
              className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full"
              style={{ background: `${color}22`, color }}
              initial={reduce ? false : { rotate: -35 }}
              animate={{ rotate: 0 }}
              transition={{
                type: "spring",
                stiffness: 700,
                damping: 14,
                delay: 0.12,
              }}
            >
              <Icon className="size-5" aria-hidden />
            </motion.span>
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline gap-2 text-[15px] font-semibold leading-snug">
                <span className="min-w-0 truncate">
                  {event.kind === "rejected" ? (
                    <span style={{ color }}>{c.objection}</span>
                  ) : (
                    <>
                      <bdi
                        style={{
                          color: event.house
                            ? HOUSE_COLOR[event.house]
                            : undefined,
                        }}
                      >
                        {event.name}
                      </bdi>{" "}
                      {event.crowned ? c.crowned : c.tried}{" "}
                      <bdi>{event.label}</bdi>
                    </>
                  )}
                </span>
                {event.kind === "verdict" && event.score !== null ? (
                  <span
                    className="ms-auto text-xl tabular-nums"
                    style={{ color }}
                  >
                    {event.score}
                  </span>
                ) : null}
              </p>
              {event.joke ? (
                <p
                  dir="auto"
                  className="mt-0.5 line-clamp-2 text-[13px] text-[#F6EFE0]/80"
                >
                  {event.joke}
                </p>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
