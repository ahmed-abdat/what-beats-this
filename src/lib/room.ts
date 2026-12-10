"use client";

import { useEffect, useRef, useState } from "react";
import type { House } from "@/lib/supabase";
import { supabase } from "@/lib/supabase";

/** Verdicts come only from the server (court_events table, written by the judge Edge Function). */
export type RoomVerdict = {
  kind: "verdict" | "rejected";
  label?: string;
  score?: number;
  joke: string;
  name?: string;
  house?: House;
  crowned?: boolean;
  at: number;
};

export type Reaction = {
  id: string;
  type: "hail" | "boo";
  house?: House;
  x: number;
  at: number;
};

function cleanReaction(p: unknown): Reaction | null {
  const r = p as Partial<Reaction> | null;
  if (!r || (r.type !== "hail" && r.type !== "boo")) return null;
  const x =
    typeof r.x === "number" && r.x >= 0 && r.x <= 1 ? r.x : Math.random();
  const house =
    r.house === "gold" || r.house === "indigo" ? r.house : undefined;
  return { id: crypto.randomUUID(), type: r.type, house, x, at: Date.now() };
}

// Realtime reuses an existing topic until it acknowledges the leave.
const leavingRooms = new Map<number, Promise<unknown>>();

export function useRoom(roomId = 1, enabled = true) {
  const channel = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [lastVerdict, setLastVerdict] = useState<RoomVerdict | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    async function connect() {
      await leavingRooms.get(roomId);
      if (disposed) return;
      const ch = supabase.channel(`room:${roomId}`, {
        config: { broadcast: { self: true } },
      });
      ch.on("broadcast", { event: "react" }, ({ payload }) => {
        if (disposed) return;
        const r = cleanReaction(payload);
        if (!r) return;
        setReactions((list) =>
          [...list.filter((x) => Date.now() - x.at < 3000), r].slice(-60),
        );
      })
        // Trusted source: only the judge function can insert court events.
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "court_events",
            filter: `room_id=eq.${roomId}`,
          },
          ({ new: row }) => {
            if (disposed) return;
            const e = row as Record<string, unknown>;
            if (e.kind !== "verdict" && e.kind !== "rejected") return;
            if (typeof e.id === "number" && typeof e.joke === "string") {
              voiceIds.set(e.joke.slice(0, 160), e.id);
            }
            setLastVerdict({
              kind: e.kind,
              label:
                typeof e.label === "string" ? e.label.slice(0, 40) : undefined,
              score: typeof e.score === "number" ? e.score : undefined,
              joke: typeof e.joke === "string" ? e.joke.slice(0, 160) : "",
              name:
                typeof e.name === "string" ? e.name.slice(0, 40) : undefined,
              house:
                e.house === "gold" || e.house === "indigo"
                  ? e.house
                  : undefined,
              crowned: e.crowned === true,
              at: Date.now(),
            });
          },
        )
        .subscribe();
      channel.current = ch;
    }
    void connect();
    return () => {
      disposed = true;
      const ch = channel.current;
      if (!ch) return;
      channel.current = null;
      const leaving = supabase.removeChannel(ch).finally(() => {
        if (leavingRooms.get(roomId) === leaving) leavingRooms.delete(roomId);
      });
      leavingRooms.set(roomId, leaving);
    };
  }, [enabled, roomId]);

  // Prune old reactions so the list stays small.
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(
      () =>
        setReactions((list) => list.filter((x) => Date.now() - x.at < 3000)),
      1000,
    );
    return () => clearInterval(id);
  }, [enabled]);

  return {
    reactions,
    lastVerdict,
    react: (type: Reaction["type"], house?: House) =>
      channel.current?.send({
        type: "broadcast",
        event: "react",
        payload: {
          id: crypto.randomUUID(),
          type,
          house,
          x: Math.random(),
          at: Date.now(),
        },
      }),
  };
}

/** Court event ids by joke text, so speak() can fetch the Judge's real voice for that event. */
const voiceIds = new Map<string, number>();
let playing: HTMLAudioElement | null = null;

export function stopSpeaking(): void {
  if (typeof window === "undefined") return;
  playing?.pause();
  playing = null;
  window.speechSynthesis?.cancel();
}

/** The Judge reads verdicts aloud (stage screen): real AI voice, browser voice as fallback. */
export function speak(text: string, locale: "en" | "fr" | "ar"): void {
  if (typeof window === "undefined") return;
  stopSpeaking();
  const id = voiceIds.get(text.slice(0, 160));
  if (!id) {
    machineVoice(text, locale);
    return;
  }
  const audio = new Audio(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/voice?id=${id}`,
  );
  playing = audio;
  const fallback = () => {
    if (playing !== audio) return;
    playing = null;
    machineVoice(text, locale);
  };
  audio.onerror = fallback;
  audio.play().catch(fallback);
}

function machineVoice(text: string, locale: "en" | "fr" | "ar"): void {
  if (!text.trim() || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = locale === "ar" ? "ar-SA" : locale === "fr" ? "fr-FR" : "en-GB";
  u.rate = 0.92;
  u.pitch = 0.7;
  const voices = window.speechSynthesis.getVoices();
  const v =
    voices.find(
      (x) =>
        x.lang.startsWith(u.lang.slice(0, 2)) &&
        /male|daniel|thomas|maged|google uk/i.test(x.name),
    ) ?? voices.find((x) => x.lang.startsWith(u.lang.slice(0, 2)));
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}

/** Tiny synthesized sound effects (no audio files). Call from a user gesture first to unlock audio. */
let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Audio =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!Audio) return null;
  ctx ??= new Audio();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function noiseBurst(a: AudioContext, dur: number, freq: number, gain: number) {
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++)
    d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

function tone(
  a: AudioContext,
  freq: number,
  dur: number,
  gain: number,
  type: OscillatorType = "sine",
  delay = 0,
) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t = a.currentTime + delay;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  unlock() {
    audio();
  },
  shutter() {
    const a = audio();
    if (!a) return;
    noiseBurst(a, 0.05, 3000, 0.5);
    setTimeout(() => noiseBurst(a, 0.04, 2200, 0.35), 70);
  },
  gavel() {
    const a = audio();
    if (!a) return;
    tone(a, 120, 0.25, 0.6, "triangle");
    noiseBurst(a, 0.08, 900, 0.6);
  },
  fanfare() {
    const a = audio();
    if (!a) return;
    [523, 659, 784, 1047].forEach((f, i) => {
      tone(a, f, 0.35, 0.18, "triangle", i * 0.11);
    });
  },
  objection() {
    const a = audio();
    if (!a) return;
    tone(a, 180, 0.4, 0.3, "sawtooth");
    tone(a, 150, 0.5, 0.25, "sawtooth", 0.12);
  },
  tick() {
    const a = audio();
    if (!a) return;
    tone(a, 1200, 0.05, 0.12, "square");
  },
};

export function buzz(pattern: number | number[]): void {
  if (typeof navigator !== "undefined" && "vibrate" in navigator)
    navigator.vibrate(pattern);
}
