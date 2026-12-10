"use client";
// PROTOTYPE: floating variant/state switcher. Visible in dev, or in prod with ?proto.

import { useEffect } from "react";

type Props = {
  variants: { key: string; name: string }[];
  current: string;
  states: readonly string[];
  state: string | null;
  onChange: (next: Record<string, string | null>) => void;
};

export function PrototypeSwitcher({
  variants,
  current,
  states,
  state,
  onChange,
}: Props) {
  const i = Math.max(
    0,
    variants.findIndex((v) => v.key === current),
  );
  const go = (d: number) =>
    onChange({
      variant: variants[(i + d + variants.length) % variants.length].key,
    });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        (el as HTMLElement)?.isContentEditable
      )
        return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div
      dir="ltr"
      className="fixed bottom-3 left-1/2 z-[9999] flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#111] p-1 font-mono text-[13px] text-white shadow-[0_6px_24px_rgba(0,0,0,0.45)] ring-1 ring-white/20"
    >
      <button
        type="button"
        onClick={() => go(-1)}
        className="h-9 w-9 rounded-full hover:bg-white/10"
        aria-label="Previous variant"
      >
        ←
      </button>
      <span className="px-2 whitespace-nowrap">
        {variants[i].key.toUpperCase()} · {variants[i].name}
      </span>
      <button
        type="button"
        onClick={() => go(1)}
        className="h-9 w-9 rounded-full hover:bg-white/10"
        aria-label="Next variant"
      >
        →
      </button>
      <select
        value={state ?? "live"}
        onChange={(e) =>
          onChange({ state: e.target.value === "live" ? null : e.target.value })
        }
        className="h-9 rounded-full bg-white/10 px-2 outline-none"
        aria-label="Preview state"
      >
        <option value="live">live</option>
        {states.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </div>
  );
}
