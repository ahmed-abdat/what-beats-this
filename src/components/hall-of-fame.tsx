"use client";

import { Crown } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { type House, supabase } from "@/lib/supabase";

export type HallOfFameRow = {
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

const LOAD_ERROR: Record<Locale, string> = {
  en: "Couldn’t load the hall of fame.",
  fr: "Impossible de charger le Panthéon.",
  ar: "تعذّر تحميل لوحة الشرف.",
};

const RETRY: Record<Locale, string> = {
  en: "Try again",
  fr: "Réessayer",
  ar: "حاول مجددًا",
};

const houseColor = (h: House | null) =>
  h === "indigo" ? "#8F8FF0" : "#E8B94A";

export function HallOfFame({
  locale,
  limit = 5,
  meName,
  className,
  previewRows,
  emptyMessage,
}: {
  locale: Locale;
  limit?: number;
  meName?: string | null;
  className?: string;
  previewRows?: HallOfFameRow[];
  emptyMessage?: string;
}) {
  // One channel per instance: the ended screen and the menu both mount a Hall of Fame,
  // and supabase-js returns the already-subscribed channel for a repeated topic.
  const subscriptionId = useId();
  const [liveRows, setLiveRows] = useState<HallOfFameRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const fetchRows = useCallback(async () => {
    const { data, error } = await supabase
      .from("hall_of_fame")
      .select("name,house,crowns,best_score,best_label,tries")
      .order("crowns", { ascending: false })
      .order("best_score", { ascending: false })
      .limit(50);
    if (data) setLiveRows(data as HallOfFameRow[]);
    setFailed(!!error && !data);
  }, []);

  useEffect(() => {
    if (previewRows) return;
    fetchRows();
    const ch = supabase
      .channel(`hall:${subscriptionId}`)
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
  }, [fetchRows, previewRows, subscriptionId]);

  const rows = previewRows ?? liveRows;
  if (!rows) {
    return (
      <section className={className} aria-busy={!failed}>
        <h3 className="vd-h">{TITLE[locale]}</h3>
        {failed ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="vd-mini flex-1">
              {LOAD_ERROR[locale]}
            </p>
            <button
              type="button"
              className="vd-btn-ghost"
              onClick={() => {
                setFailed(false);
                fetchRows();
              }}
            >
              {RETRY[locale]}
            </button>
          </div>
        ) : (
          <div className="vd-hof" aria-hidden="true">
            <span className="vd-skel" />
            <span className="vd-skel w-5/6" />
            <span className="vd-skel w-2/3" />
          </div>
        )}
      </section>
    );
  }
  if (!rows.length && !emptyMessage) return null;
  const top = rows.slice(0, limit);
  const meIdx = meName ? rows.findIndex((r) => r.name === meName) : -1;
  const shown: { r: HallOfFameRow; rank: number }[] = top.map((r, i) => ({
    r,
    rank: i + 1,
  }));
  if (meIdx >= limit) shown.push({ r: rows[meIdx], rank: meIdx + 1 });

  return (
    <section className={className}>
      <h3 className="vd-h">{TITLE[locale]}</h3>
      {!rows.length ? <p className="vd-mini">{emptyMessage}</p> : null}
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
