"use client";

import { Crown } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { type House, supabase } from "@/lib/supabase";

type Row = {
  name: string;
  house: House | null;
  crowns: number;
  best_score: number;
  best_label: string | null;
  tries: number;
};

const TITLE: Record<Locale, string> = {
  en: "Hall of fame",
  fr: "Panthéon",
  ar: "لوحة الشرف",
};

const houseColor = (h: House | null) =>
  h === "indigo" ? "#8F8FF0" : "#E8B94A";

export function HallOfFame({
  locale,
  limit = 5,
  meName,
  className,
}: {
  locale: Locale;
  limit?: number;
  meName?: string | null;
  className?: string;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const fetchRows = useCallback(async () => {
    const { data } = await supabase
      .from("hall_of_fame")
      .select("name,house,crowns,best_score,best_label,tries")
      .order("crowns", { ascending: false })
      .order("best_score", { ascending: false })
      .limit(50);
    if (data) setRows(data as Row[]);
  }, []);

  useEffect(() => {
    fetchRows();
    const ch = supabase
      .channel("hall")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "challenges" },
        () => {
          fetchRows();
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [fetchRows]);

  const top = rows.slice(0, limit);
  const meIdx = meName ? rows.findIndex((r) => r.name === meName) : -1;
  const shown: { r: Row; rank: number }[] = top.map((r, i) => ({
    r,
    rank: i + 1,
  }));
  if (meIdx >= limit) shown.push({ r: rows[meIdx], rank: meIdx + 1 });
  if (!shown.length) return null;

  return (
    <section className={className}>
      <h3 className="vd-h">{TITLE[locale]}</h3>
      <ol className="vd-hof">
        {shown.map(({ r, rank }) => (
          <li key={`${rank}-${r.name}`} className="vd-hof-row">
            <span className="vd-num vd-hof-rank">{rank}</span>
            <span
              className="vd-hof-name"
              style={{ color: houseColor(r.house) }}
            >
              <bdi>{r.name}</bdi>
            </span>
            <span className="vd-num vd-hof-crowns">
              <Crown className="size-4" aria-hidden />
              {r.crowns}
            </span>
            <span className="vd-num vd-hof-best">{r.best_score}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
