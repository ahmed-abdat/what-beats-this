"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  detectLocale,
  LOCALES,
  type Locale,
  lawName,
  strings,
} from "@/lib/i18n";
import { supabase, type Throne, type Verdict } from "@/lib/supabase";

type Phase = "idle" | "judging" | "result";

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
    if (status === 429) return { kind: "slow" };
    return { kind: "recess" };
  }
  if (data?.rejected) return { kind: "rejected", joke: data.joke };
  if (data?.recess) return { kind: "recess" };
  return { kind: "verdict", ...data };
}

function useCountUp(target: number, run: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) return setN(0);
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1100);
      setN(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run]);
  return n;
}

export default function Game() {
  const [locale, setLocale] = useState<Locale>("en");
  const [throne, setThrone] = useState<Throne | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const t = strings(locale);
  const rtl = locale === "ar";

  useEffect(() => setLocale(detectLocale()), []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = rtl ? "rtl" : "ltr";
  }, [locale, rtl]);

  useEffect(() => {
    supabase
      .from("throne")
      .select(
        "law, champion_label, champion_score, champion_joke, champion_image_url, defences",
      )
      .eq("id", 1)
      .single()
      .then(({ data }) => data && setThrone(data as Throne));
    const channel = supabase
      .channel("throne")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "throne" },
        (payload) => setThrone(payload.new as Throne),
      )
      .subscribe();
    ensureUser().catch(() => {});
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const onFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      setPreview(URL.createObjectURL(file));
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

  const score = useCountUp(
    verdict?.kind === "verdict" ? verdict.score : 0,
    phase === "result",
  );
  const reset = () => {
    setPhase("idle");
    setVerdict(null);
    setPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-ink text-cream">
      {/* Champion photo, full bleed */}
      <div className="absolute inset-0">
        {throne?.champion_image_url ? (
          // biome-ignore lint/performance/noImgElement: remote public bucket, dynamic
          <img
            key={throne.champion_image_url}
            src={throne.champion_image_url}
            alt={throne.champion_label}
            className="h-full w-full animate-[reveal_700ms_ease-out] object-cover opacity-70"
          />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(circle_at_50%_35%,#3a2a10,transparent_65%)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-ink/80 via-ink/10 to-ink" />
      </div>

      {/* Top bar */}
      <header className="relative z-10 flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <h1 className="font-display text-lg tracking-wide text-gold">
          {t.title}
        </h1>
        <div className="flex gap-1 rounded-full bg-black/40 p-1 text-xs backdrop-blur">
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLocale(l)}
              className={`rounded-full px-2.5 py-1 uppercase ${l === locale ? "bg-gold text-ink" : "text-cream/70"}`}
            >
              {l}
            </button>
          ))}
        </div>
      </header>

      {/* Law */}
      <section className="relative z-10 mt-6 px-4 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-cream/60">
          {t.law}
        </p>
        <p className="mt-1 font-display text-5xl leading-none text-gold drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]">
          {throne ? lawName(throne.law, locale) : "…"}
          <span className="ms-2 align-middle text-xl text-cream/80">
            {t.wins}
          </span>
        </p>
      </section>

      <div className="flex-1" />

      {/* Champion card */}
      {phase === "idle" && throne && (
        <section className="relative z-10 px-4 pb-4">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-cream/60">
                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-red-500" />
                {t.champion} · {t.live}
              </p>
              <p className="truncate font-display text-3xl">
                {throne.champion_image_url ? throne.champion_label : t.empty}
              </p>
              {throne.champion_joke && (
                <p className="mt-1 line-clamp-2 text-sm italic text-cream/75">
                  “{throne.champion_joke}”
                </p>
              )}
            </div>
            <div className="shrink-0 text-end">
              <p className="font-display text-6xl leading-none text-gold tabular-nums">
                {throne.champion_score}
              </p>
              <p className="mt-1 text-xs text-cream/60">
                {throne.defences}/5 {t.defences}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Judging */}
      {phase === "judging" && (
        <section className="relative z-10 flex flex-col items-center gap-4 px-4 pb-10">
          {preview && (
            // biome-ignore lint/performance/noImgElement: local blob preview
            <img
              src={preview}
              alt=""
              className="h-48 w-48 animate-pulse rounded-3xl border-2 border-gold object-cover shadow-2xl"
            />
          )}
          <p className="font-display text-xl text-gold">{t.judging}</p>
        </section>
      )}

      {/* Result */}
      {phase === "result" && verdict && (
        <section className="relative z-10 flex flex-col items-center gap-3 px-4 pb-6 text-center">
          {preview && (
            // biome-ignore lint/performance/noImgElement: local blob preview
            <img
              src={preview}
              alt=""
              className={`h-40 w-40 rounded-3xl border-2 object-cover shadow-2xl ${
                verdict.kind === "verdict" && verdict.crowned
                  ? "border-gold"
                  : "border-cream/30"
              }`}
            />
          )}
          {verdict.kind === "verdict" && (
            <>
              <p className="text-sm text-cream/70">{verdict.label}</p>
              <p
                className={`font-display text-8xl leading-none tabular-nums ${verdict.crowned ? "text-gold" : "text-cream"}`}
              >
                {score}
              </p>
              <p
                className={`font-display text-2xl ${verdict.crowned ? "animate-[stamp_400ms_ease-out_1.1s_both] text-gold" : "text-cream/70"}`}
              >
                {verdict.crowned
                  ? `👑 ${t.crowned}`
                  : `${t.notEnough} · ${verdict.championScore} ${t.vs}`}
              </p>
              <p className="max-w-sm text-base italic text-cream/85">
                “{verdict.joke}”
              </p>
            </>
          )}
          {verdict.kind === "rejected" && (
            <>
              <p className="font-display text-4xl text-red-400">{t.rejected}</p>
              <p className="max-w-sm text-base italic text-cream/85">
                “{verdict.joke}”
              </p>
            </>
          )}
          {verdict.kind === "recess" && (
            <p className="font-display text-xl">{t.recess}</p>
          )}
          {verdict.kind === "slow" && (
            <p className="font-display text-xl">{t.slow}</p>
          )}
        </section>
      )}

      {/* Camera button */}
      <footer className="relative z-10 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <button
          type="button"
          disabled={phase === "judging"}
          onClick={() => {
            if (phase === "result") reset();
            inputRef.current?.click();
          }}
          className="flex h-16 w-full items-center justify-center gap-3 rounded-full bg-gold font-display text-2xl text-ink shadow-[0_8px_30px_rgba(232,185,74,0.35)] transition active:scale-[0.97] disabled:opacity-50"
        >
          <span aria-hidden>📸</span>
          {phase === "result" ? t.again : t.beatIt}
        </button>
      </footer>
    </main>
  );
}
