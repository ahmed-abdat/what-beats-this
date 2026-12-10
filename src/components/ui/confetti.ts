import confetti from "canvas-confetti";

/** Crown burst. No-op under reduced motion. */
export function crownBurst(colors: string[]): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const base = {
    particleCount: 70,
    spread: 70,
    startVelocity: 45,
    colors,
    disableForReducedMotion: true,
  };
  confetti({ ...base, angle: 60, origin: { x: 0, y: 0.7 } });
  confetti({ ...base, angle: 120, origin: { x: 1, y: 0.7 } });
}
