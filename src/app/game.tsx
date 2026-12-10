"use client";

import { FunctionRegion } from "@supabase/supabase-js";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LawPicker, RoundRecap } from "@/components/law-picker";
import { Button } from "@/components/ui/button";
import { detectLocale, type Locale, lawName, strings } from "@/lib/i18n";
import {
  type Challenge,
  effectiveScore,
  type Player,
  type Round,
  supabase,
  type Throne,
  type Verdict,
} from "@/lib/supabase";
import type { Phase, VariantProps } from "./_prototype/contract";
import { mockProps, PREVIEW_STATES } from "./_prototype/mock";
import { PrototypeSwitcher } from "./_prototype/switcher";
import { VariantD } from "./_prototype/variant-d";

const VARIANTS = {
  d: { name: "Court (final)", C: VariantD },
} as const;
type VariantKey = keyof typeof VARIANTS;

async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("blob"))),
      "image/jpeg",
      0.82,
    ),
  );
}

async function ensureUser(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: signIn, error } = await supabase.auth.signInAnonymously();
  if (error || !signIn.user) throw error ?? new Error("auth");
  return signIn.user.id;
}

async function judge(file: File, locale: Locale): Promise<Verdict> {
  const uid = await ensureUser();
  const blob = await shrink(file);
  const path = `${uid}/${crypto.randomUUID()}.jpg`;
  const { error: upErr } = await supabase.storage
    .from("photos")
    .upload(path, blob, { contentType: "image/jpeg" });
  if (upErr) return { kind: "recess" };
  // Run the judge in Paris, next to the database it calls several times per verdict.
  const { data, error } = await supabase.functions.invoke("judge", {
    body: { path, locale },
    region: FunctionRegion.EuWest3,
  });
  if (error) {
    const status = (error as { context?: Response }).context?.status;
    if (status === 409) return { kind: "closed" };
    if (status === 403) return { kind: "banned" };
    return status === 429 ? { kind: "slow" } : { kind: "recess" };
  }
  if (data?.rejected) return { kind: "rejected", joke: data.joke };
  if (data?.recess) return { kind: "recess" };
  return { kind: "verdict", ...data };
}

function useLiveGame(locale: Locale, enabled: boolean) {
  const [throne, setThrone] = useState<Throne | null>(null);
  const [me, setMe] = useState<Player | null>(null);
  const [joinFailed, setJoinFailed] = useState(false);
  const [feed, setFeed] = useState<Challenge[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    let receivedThroneUpdate = false;
    let feedRev: number | undefined;
    let disposed = false;
    supabase
      .from("throne")
      .select("*")
      .eq("id", 1)
      .single()
      .then(({ data }) => {
        if (data && !disposed && !receivedThroneUpdate) {
          feedRev ??= (data as Throne).feed_rev;
          setThrone(data as Throne);
        }
      });
    const loadFeed = () =>
      supabase
        .from("challenges")
        .select("*")
        .eq("hidden", false)
        .order("created_at", { ascending: false })
        .limit(12)
        .then(({ data }) => data && !disposed && setFeed(data as Challenge[]));
    loadFeed();
    supabase
      .from("rounds")
      .select("*")
      .order("ended_at", { ascending: false })
      .limit(3)
      .then(({ data }) => data && setRounds(data as Round[]));
    const channel = supabase
      .channel("court")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "throne" },
        (p) => {
          receivedThroneUpdate = true;
          const next = p.new as Throne;
          if (feedRev !== undefined && next.feed_rev !== feedRev) loadFeed();
          feedRev = next.feed_rev;
          setThrone(next);
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "challenges" },
        (p) => setFeed((f) => [p.new as Challenge, ...f].slice(0, 12)),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "challenges" },
        (p) => {
          const c = p.new as Challenge;
          setFeed((f) =>
            c.hidden
              ? f.filter((x) => x.id !== c.id)
              : f.map((x) => (x.id === c.id ? c : x)),
          );
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "rounds" },
        (p) => setRounds((r) => [p.new as Round, ...r].slice(0, 3)),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "rounds" },
        (p) =>
          setRounds((r) =>
            r.map((x) => (x.id === (p.new as Round).id ? (p.new as Round) : x)),
          ),
      )
      .subscribe();
    return () => {
      disposed = true;
      supabase.removeChannel(channel);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || joinFailed) return;
    let disposed = false;
    ensureUser()
      .then(() => supabase.rpc("join_court"))
      .then(({ data, error }) => {
        if (disposed) return;
        const row = Array.isArray(data) ? data[0] : data;
        if (error || !row) setJoinFailed(true);
        else setMe(row as Player);
      })
      .catch(() => {
        if (!disposed) setJoinFailed(true);
      });
    return () => {
      disposed = true;
    };
  }, [enabled, joinFailed]);

  async function saveName(name: string) {
    const { data, error } = await supabase.rpc("set_my_name", { p_name: name });
    const row = Array.isArray(data) ? data[0] : data;
    if (error || !row) throw new Error(error?.message ?? "Missing player");
    setMe(row as Player);
  }

  const status = throne?.status ?? "live";
  const active = !!throne && status === "live";
  const endsAt = throne?.round_ends_at
    ? Date.parse(throne.round_ends_at)
    : null;
  const remainingMs =
    status === "paused"
      ? (throne?.paused_remaining_ms ?? null)
      : active && endsAt !== null
        ? endsAt - now
        : null;
  const secondsLeft =
    remainingMs === null ? null : Math.max(0, Math.ceil(remainingMs / 1000));
  const buzzer =
    active && endsAt !== null && now >= endsAt && now - endsAt < 4000;

  // Whoever sees the clock hit zero nudges the server; tick_round is idempotent.
  const ticked = useRef<number | null>(null);
  useEffect(() => {
    if (
      enabled &&
      active &&
      endsAt &&
      now >= endsAt &&
      ticked.current !== endsAt
    ) {
      ticked.current = endsAt;
      supabase.rpc("tick_round").then(() => {});
    }
  }, [enabled, active, endsAt, now]);

  const scoreTime =
    status === "paused" && throne?.paused_at
      ? Date.parse(throne.paused_at)
      : now;
  const effective = throne?.crowned_at
    ? effectiveScore(throne, scoreTime)
    : (throne?.champion_score ?? 0);
  return {
    throne,
    me,
    joinFailed,
    retryJoin: () => setJoinFailed(false),
    saveName,
    feed,
    rounds,
    secondsLeft,
    buzzer,
    effective,
    law: throne ? lawName(throne.law, locale) : "",
  };
}

export default function Game() {
  const params = useSearchParams();
  const router = useRouter();
  const variant = (params.get("variant") ?? "d") as VariantKey;
  const preview = params.get("state");
  const [locale, setLocale] = useState<Locale>("en");
  const [phase, setPhase] = useState<Phase>("idle");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [intro, setIntro] = useState(false);
  const [previewName, setPreviewName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const live = useLiveGame(locale, !preview);
  const courtLive = !!live.throne && (live.throne.status ?? "live") === "live";
  const canSubmit =
    !preview &&
    courtLive &&
    phase !== "judging" &&
    verdict?.kind !== "closed" &&
    verdict?.kind !== "banned";
  const rtl = locale === "ar";

  useEffect(() => {
    setLocale(detectLocale());
    try {
      setIntro(!localStorage.getItem("wbt-intro"));
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = rtl ? "rtl" : "ltr";
  }, [locale, rtl]);

  // Court Jesters: any open client nudges the server; it only moves when the round has been quiet.
  useEffect(() => {
    if (preview || !courtLive || live.throne?.jesters_enabled === false) return;
    const id = setInterval(() => {
      supabase.rpc("jester_move").then(
        () => {},
        () => {},
      );
    }, 6000);
    return () => clearInterval(id);
  }, [preview, courtLive, live.throne?.jesters_enabled]);

  const lastFile = useRef<File | null>(null);
  const onFile = useCallback(
    async (file: File | undefined) => {
      if (!file || !canSubmit) return;
      lastFile.current = file;
      setPhoto(URL.createObjectURL(file));
      setPhase("judging");
      setVerdict(null);
      const v = await judge(file, locale).catch(
        (): Verdict => ({ kind: "recess" }),
      );
      setVerdict(v);
      setPhase("result");
      if (navigator.vibrate)
        navigator.vibrate(
          v.kind === "verdict" && v.crowned ? [60, 40, 120] : 40,
        );
    },
    [canSubmit, locale],
  );

  const reset = useCallback(() => {
    if (verdict?.kind === "banned") return;
    setPhase("idle");
    setVerdict(null);
    setPhoto(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [verdict?.kind]);

  const base: VariantProps = {
    locale,
    setLocale,
    t: strings(locale),
    rtl,
    ...live,
    phase,
    verdict,
    preview: photo,
    intro,
    dismissIntro: () => {
      setIntro(false);
      try {
        localStorage.setItem("wbt-intro", "1");
      } catch {}
    },
    snap: () => {
      if (!canSubmit) return;
      if (phase === "result") reset();
      inputRef.current?.click();
    },
    reset,
  };
  const props = preview
    ? mockProps(
        { ...base, saveName: async (name) => setPreviewName(name) },
        preview,
        previewName,
      )
    : base;
  const { C } = VARIANTS[variant] ?? VARIANTS.d;

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        disabled={!canSubmit}
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      <C {...props} />
      {preview || !courtLive ? null : (
        <RoundRecap
          throne={base.throne}
          rounds={base.rounds}
          me={base.me}
          locale={locale}
          secondsLeft={base.secondsLeft ?? 0}
        />
      )}
      {preview ? null : (
        <LawPicker
          throne={courtLive && verdict?.kind !== "banned" ? base.throne : null}
          rounds={base.rounds}
          me={base.me}
          locale={locale}
          secondsLeft={base.secondsLeft ?? 0}
        />
      )}
      {process.env.NODE_ENV !== "production" || params.has("proto") ? (
        <PrototypeSwitcher
          variants={Object.entries(VARIANTS).map(([k, v]) => ({
            key: k,
            name: v.name,
          }))}
          current={variant}
          states={PREVIEW_STATES}
          state={preview}
          onChange={(next) => {
            const q = new URLSearchParams(params.toString());
            for (const [k, v] of Object.entries(next)) {
              if (v === null) q.delete(k);
              else q.set(k, v);
            }
            router.replace(`?${q.toString()}`, { scroll: false });
          }}
        />
      ) : null}
    </>
  );
}

const BEAT = {
  en: {
    title: "The buzzer beat you",
    sub: "Your photo was judged under the old law. New law:",
    retry: "Enter it in this round",
    other: "Snap another",
  },
  fr: {
    title: "Le buzzer a été plus rapide",
    sub: "Ta photo a été jugée sous l'ancienne loi. Nouvelle loi :",
    retry: "La présenter à cette manche",
    other: "Prendre une autre photo",
  },
  ar: {
    title: "سبقتك الصافرة",
    sub: "حُكم على صورتك بالقانون السابق. القانون الجديد:",
    retry: "قدّمها في هذه الجولة",
    other: "صوّر غرضًا آخر",
  },
} as const;

/** A photo judged across the buzzer can't crown: explain it and offer to re-enter it under the new law. */
function BuzzerBeat({
  locale,
  law,
  onRetry,
  onNew,
}: {
  locale: Locale;
  law: string;
  onRetry: () => void;
  onNew: () => void;
}) {
  const c = BEAT[locale];
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 6000); // judge cooldown is 8 s per attempt
    return () => clearTimeout(id);
  }, []);
  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      className="fixed inset-0 z-50 grid place-items-end bg-black/70 backdrop-blur-sm sm:place-items-center"
    >
      <div className="w-full max-w-md rounded-t-3xl bg-[#16130E] px-6 pt-7 pb-[max(24px,env(safe-area-inset-bottom))] text-[#F6EFE0] sm:rounded-3xl">
        <h2 className="text-2xl font-semibold">{c.title}</h2>
        <p className="mt-2 text-[#F6EFE0]/80">
          {c.sub} <b className="text-[#E8B94A]">{law}</b>
        </p>
        <div className="mt-6 grid gap-3">
          <Button
            size="lg"
            className="h-14 text-base font-semibold"
            disabled={!ready}
            onClick={onRetry}
          >
            {c.retry}
          </Button>
          <Button
            size="lg"
            variant="secondary"
            className="h-14 text-base"
            onClick={onNew}
          >
            {c.other}
          </Button>
        </div>
      </div>
    </div>
  );
}
