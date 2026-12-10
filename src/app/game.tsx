"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LawPicker, RoundRecap } from "@/components/law-picker";
import { LiveTicker } from "@/components/live-ticker";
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
  const { data, error } = await supabase.functions.invoke("judge", {
    body: { path, locale },
  });
  if (error) {
    const status = (error as { context?: Response }).context?.status;
    return status === 429 ? { kind: "slow" } : { kind: "recess" };
  }
  if (data?.rejected) return { kind: "rejected", joke: data.joke };
  if (data?.recess) return { kind: "recess" };
  return { kind: "verdict", ...data };
}

function useLiveGame(locale: Locale) {
  const [throne, setThrone] = useState<Throne | null>(null);
  const [me, setMe] = useState<Player | null>(null);
  const [feed, setFeed] = useState<Challenge[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const loadThrone = () =>
      supabase
        .from("throne")
        .select("*")
        .eq("id", 1)
        .single()
        .then(({ data }) => data && setThrone(data as Throne));
    loadThrone();
    supabase
      .from("challenges")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(12)
      .then(({ data }) => data && setFeed(data as Challenge[]));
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
        (p) => setThrone(p.new as Throne),
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "challenges" },
        (p) => setFeed((f) => [p.new as Challenge, ...f].slice(0, 12)),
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
    ensureUser()
      .then(() => supabase.rpc("join_court"))
      .then((res) => {
        const row = Array.isArray(res?.data) ? res.data[0] : res?.data;
        if (row) setMe(row as Player);
      })
      .catch(() => {});
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const endsAt = throne?.round_ends_at
    ? Date.parse(throne.round_ends_at)
    : null;
  const secondsLeft = endsAt
    ? Math.max(0, Math.ceil((endsAt - now) / 1000))
    : null;
  const buzzer = endsAt !== null && now >= endsAt && now - endsAt < 4000;

  // Whoever sees the clock hit zero nudges the server; tick_round is idempotent.
  const ticked = useRef<number | null>(null);
  useEffect(() => {
    if (endsAt && now >= endsAt && ticked.current !== endsAt) {
      ticked.current = endsAt;
      supabase.rpc("tick_round").then(() => {});
    }
  }, [endsAt, now]);

  const effective = throne?.crowned_at
    ? effectiveScore(throne, now)
    : (throne?.champion_score ?? 0);
  return {
    throne,
    me,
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
  const inputRef = useRef<HTMLInputElement>(null);
  const live = useLiveGame(locale);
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

  const onFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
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
    [locale],
  );

  const reset = useCallback(() => {
    setPhase("idle");
    setVerdict(null);
    setPhoto(null);
    if (inputRef.current) inputRef.current.value = "";
  }, []);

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
      if (phase === "result") reset();
      inputRef.current?.click();
    },
    reset,
  };
  const props = preview ? mockProps(base, preview) : base;
  const { C } = VARIANTS[variant] ?? VARIANTS.d;

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      <C {...props} />
      {preview ? null : (
        <LiveTicker myName={base.me?.name ?? null} locale={locale} />
      )}
      {preview ? null : (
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
          throne={base.throne}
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
