"use client";

import { useEffect, useRef, useState } from "react";
import type { House } from "@/lib/supabase";
import { supabase } from "@/lib/supabase";

/** Live room events over Supabase Realtime Broadcast (no database writes). */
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

export function useRoom() {
  const channel = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [lastVerdict, setLastVerdict] = useState<RoomVerdict | null>(null);

  useEffect(() => {
    const ch = supabase.channel("room", {
      config: { broadcast: { self: true } },
    });
    ch.on("broadcast", { event: "react" }, ({ payload }) => {
      const r = payload as Reaction;
      setReactions((list) =>
        [...list.filter((x) => Date.now() - x.at < 3000), r].slice(-60),
      );
    })
      .on("broadcast", { event: "verdict" }, ({ payload }) =>
        setLastVerdict(payload as RoomVerdict),
      )
      .subscribe();
    channel.current = ch;
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);

  // Prune old reactions so the list stays small.
  useEffect(() => {
    const id = setInterval(
      () =>
        setReactions((list) => list.filter((x) => Date.now() - x.at < 3000)),
      1000,
    );
    return () => clearInterval(id);
  }, []);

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
    announce: (v: Omit<RoomVerdict, "at">) =>
      channel.current?.send({
        type: "broadcast",
        event: "verdict",
        payload: { ...v, at: Date.now() },
      }),
  };
}

/** The Judge reads verdicts aloud (stage screen). Deadpan: low pitch, slow. */
export function speak(text: string, locale: "en" | "fr" | "ar"): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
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
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

/** Tiny synthesized sound effects (no audio files). Call from a user gesture first to unlock audio. */
let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  ctx ??= new (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext
  )();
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
