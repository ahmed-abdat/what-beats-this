"use client";
// PROTOTYPE variant B: "Court in session". The Royal Judge is the screen's main character.
// Phone: Judge + bench (law, clock) on top, champion evidence card, court transcript, shutter button.
// Desktop (>=1024px): Gold bench | Judge + throne + countdown | Indigo bench, transcript marquee below.

import {
  Aperture,
  Crown,
  Droplet,
  Ellipsis,
  Gavel,
  Hourglass,
  Moon,
  ShieldAlert,
} from "lucide-react";
import { MotionConfig, motion, useReducedMotion } from "motion/react";
import { Big_Shoulders, Inter, Lalezar, Tajawal } from "next/font/google";
import { useEffect } from "react";
import { Logo } from "@/components/brand/logo";
import { LocaleMenu } from "@/components/locale-menu";
import { AnimatedList } from "@/components/ui/animated-list";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { BorderBeam } from "@/components/ui/border-beam";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { crownBurst } from "@/components/ui/confetti";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Marquee } from "@/components/ui/marquee";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { type Locale, lawName } from "@/lib/i18n";
import type { Challenge, House, Verdict } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import type { VariantProps } from "./contract";

const display = Big_Shoulders({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-vb-display",
});
const displayAr = Lalezar({
  subsets: ["arabic", "latin"],
  weight: "400",
  variable: "--font-vb-display-ar",
});
const body = Inter({ subsets: ["latin"], variable: "--font-vb-body" });
const bodyAr = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700"],
  variable: "--font-vb-body-ar",
});
const FONT_VARS = cn(
  display.variable,
  displayAr.variable,
  body.variable,
  bodyAr.variable,
);

/* ------------------------------------------------------------------ copy */

const COPY = {
  en: {
    session: "Court in session",
    rulesTitle: "How the court works",
    rule1: "Snap a real object that fits the law.",
    rule2:
      "The Judge scores it 0–100. The champion’s score melts 1 point a second.",
    rule3:
      "Beat the melted score by 3 to take the throne. When the 45 s run out, the throne’s house wins the round.",
    youAre: "You are",
    ofHouse: "of House",
    clerk: "The clerk is writing your name",
    enter: "Enter the court",
    present: "Present evidence",
    another: "Present another",
    every8: "One photo every 8 s. No people, screens or text.",
    assembling: "The court is assembling",
    emptyLine: "The throne is empty. The first valid object takes it.",
    anyValid: "Any valid object",
    needed: "Needed",
    yours: "Your score",
    shortBy: "Short by",
    newChampion: "New champion",
    roundOver: "Round over",
    wins: "wins the round",
    nobody: "Nobody held the throne",
    nextLaw: "A new law and an empty throne are coming",
    gold: "Gold",
    indigo: "Indigo",
    house: "House",
    record: "Court record",
    exhibit: "Exhibit A",
    yourExhibit: "Your exhibit",
    melting: "melting 1/s",
    beat: "Beat",
    noCases: "No cases yet. Be the first.",
    phone: "Play on your phone: open this page and snap an object.",
    lawOf: "Law of round",
    finalLaw: "Final law",
    rounds: "Rounds won",
    holds: "Holds the throne",
    menu: "Court menu",
    language: "Language",
    you: "You",
    secs: "s",
    on: "on",
    throneNow: "Throne",
    inadmissible: "Inadmissible",
    recessShort: "Court in recess",
    tooFast: "Too fast",
    review: "Under review",
    firstWins: "First valid object wins",
  },
  fr: {
    session: "La cour siège",
    rulesTitle: "Comment juge la cour",
    rule1: "Photographie un vrai objet qui respecte la loi.",
    rule2:
      "Le Juge note de 0 à 100. Le score du champion fond d’1 point par seconde.",
    rule3:
      "Bats le score fondu de 3 pour prendre le trône. À la fin des 45 s, la maison du trône gagne la manche.",
    youAre: "Tu es",
    ofHouse: "de la Maison",
    clerk: "Le greffier écrit ton nom",
    enter: "Entrer dans la cour",
    present: "Présenter une preuve",
    another: "Une autre preuve",
    every8: "Une photo toutes les 8 s. Ni personnes, ni écrans, ni texte.",
    assembling: "La cour se réunit",
    emptyLine: "Le trône est vide. Le premier objet valide le prend.",
    anyValid: "Tout objet valide",
    needed: "Requis",
    yours: "Ton score",
    shortBy: "Il manque",
    newChampion: "Nouveau champion",
    roundOver: "Fin de la manche",
    wins: "gagne la manche",
    nobody: "Personne n’a tenu le trône",
    nextLaw: "Nouvelle loi, trône vide",
    gold: "Or",
    indigo: "Indigo",
    house: "Maison",
    record: "Procès-verbal",
    exhibit: "Pièce A",
    yourExhibit: "Ta pièce",
    melting: "fond 1/s",
    beat: "Battre",
    noCases: "Aucune affaire. Sois le premier.",
    phone:
      "Joue depuis ton téléphone : ouvre cette page et photographie un objet.",
    lawOf: "Loi de la manche",
    finalLaw: "Loi finale",
    rounds: "Manches gagnées",
    holds: "Tient le trône",
    menu: "Menu de la cour",
    language: "Langue",
    you: "Toi",
    secs: "s",
    on: "sur",
    throneNow: "Trône",
    inadmissible: "Irrecevable",
    recessShort: "Séance suspendue",
    tooFast: "Trop rapide",
    review: "En délibéré",
    firstWins: "Le premier objet valide gagne",
  },
  ar: {
    session: "المحكمة منعقدة",
    rulesTitle: "كيف تحكم المحكمة",
    rule1: "صوّر شيئًا حقيقيًا يناسب القانون.",
    rule2: "يمنحه القاضي من 0 إلى 100. ونتيجة البطل تذوب نقطة كل ثانية.",
    rule3:
      "تفوّق على النتيجة الذائبة بـ3 نقاط لتأخذ العرش. وعند انتهاء الـ45 ثانية يفوز بيت صاحب العرش بالجولة.",
    youAre: "أنت",
    ofHouse: "من بيت",
    clerk: "الكاتب يدوّن اسمك",
    enter: "ادخل المحكمة",
    present: "قدّم الدليل",
    another: "قدّم دليلًا آخر",
    every8: "صورة واحدة كل 8 ثوانٍ. لا أشخاص ولا شاشات ولا نصوص.",
    assembling: "المحكمة تنعقد",
    emptyLine: "العرش شاغر. أول شيء صالح يأخذه.",
    anyValid: "أي شيء صالح",
    needed: "المطلوب",
    yours: "نتيجتك",
    shortBy: "ينقصك",
    newChampion: "بطل جديد",
    roundOver: "انتهت الجولة",
    wins: "يفوز بالجولة",
    nobody: "لم يحتفظ أحد بالعرش",
    nextLaw: "قانون جديد وعرش شاغر قادمان",
    gold: "الذهب",
    indigo: "النيلي",
    house: "بيت",
    record: "محضر الجلسة",
    exhibit: "الدليل أ",
    yourExhibit: "دليلك",
    melting: "يذوب 1/ث",
    beat: "تفوّق على",
    noCases: "لا قضايا بعد. كن الأول.",
    phone: "العب من هاتفك: افتح هذه الصفحة وصوّر شيئًا.",
    lawOf: "قانون الجولة",
    finalLaw: "القانون الأخير",
    rounds: "الجولات الفائزة",
    holds: "يحتفظ بالعرش",
    menu: "قائمة المحكمة",
    language: "اللغة",
    you: "أنت",
    secs: "ث",
    on: "عن",
    throneNow: "العرش",
    inadmissible: "دليل مرفوض",
    recessShort: "المحكمة في استراحة",
    tooFast: "أسرع من اللازم",
    review: "قيد المداولة",
    firstWins: "أول شيء صالح يفوز",
  },
} satisfies Record<Locale, Record<string, string>>;
type Copy = (typeof COPY)["en"];

/* ---------------------------------------------------------------- tokens */

const CSS = `
.vb {
  --vb-night: oklch(0.165 0.03 28);
  --vb-night-2: oklch(0.2 0.035 32);
  --vb-walnut: oklch(0.26 0.045 45);
  --vb-walnut-2: oklch(0.32 0.05 50);
  --vb-oxblood: oklch(0.34 0.11 24);
  --vb-blood: oklch(0.64 0.19 28);
  --vb-brass: oklch(0.8 0.12 82);
  --vb-brass-dim: oklch(0.6 0.08 75);
  --vb-parch: oklch(0.94 0.028 85);
  --vb-parch-2: oklch(0.8 0.035 78);
  --vb-ink: oklch(0.21 0.03 40);
  --vb-gold: oklch(0.85 0.14 88);
  --vb-indigo: oklch(0.56 0.17 280);
  --vb-indigo-hi: oklch(0.79 0.1 280);
  --vb-ease: cubic-bezier(0.23, 1, 0.32, 1);
  --vb-display: var(--font-vb-display), "Arial Narrow", sans-serif;
  --vb-body: var(--font-vb-body), system-ui, sans-serif;
  --background: var(--vb-night);
  --foreground: var(--vb-parch);
  --card: var(--vb-walnut);
  --card-foreground: var(--vb-parch);
  --popover: var(--vb-night-2);
  --popover-foreground: var(--vb-parch);
  --primary: var(--vb-brass);
  --primary-foreground: var(--vb-ink);
  --secondary: var(--vb-walnut-2);
  --secondary-foreground: var(--vb-parch);
  --muted: oklch(0.3 0.04 40);
  --muted-foreground: var(--vb-parch-2);
  --accent: var(--vb-walnut-2);
  --accent-foreground: var(--vb-parch);
  --border: oklch(0.8 0.12 82 / 0.18);
  --input: oklch(0.8 0.12 82 / 0.25);
  --ring: var(--vb-brass);
  --destructive: var(--vb-blood);
  --radius: 0.5rem;
  color-scheme: dark;
  color: var(--vb-parch);
  font-family: var(--vb-body);
  -webkit-tap-highlight-color: transparent;
}
.vb.vb-ar {
  --vb-display: var(--font-vb-display-ar), var(--font-vb-display), sans-serif;
  --vb-body: var(--font-vb-body-ar), var(--font-vb-body), system-ui, sans-serif;
}
.vb ::selection { background: var(--vb-brass); color: var(--vb-ink); }
.vb :focus-visible { outline: 2px solid var(--vb-brass); outline-offset: 2px; }
.vb * { scrollbar-color: var(--vb-brass-dim) transparent; }
.vb-display { font-family: var(--vb-display); font-weight: 700; line-height: 0.95; letter-spacing: 0.01em; }
.vb-ar .vb-display { font-weight: 400; line-height: 1.25; letter-spacing: 0; }
.vb-num { font-variant-numeric: tabular-nums; font-feature-settings: "tnum"; }
.vb-room {
  background:
    radial-gradient(60% 42% at 50% 14%, oklch(0.42 0.09 60 / 0.42), transparent 70%),
    linear-gradient(180deg, var(--vb-night-2), var(--vb-night) 55%);
}
.vb-wood {
  background:
    repeating-linear-gradient(92deg, oklch(1 0 0 / 0.018) 0 2px, transparent 2px 9px),
    linear-gradient(180deg, var(--vb-walnut-2), var(--vb-walnut));
  box-shadow: inset 0 1px 0 oklch(0.8 0.12 82 / 0.28), 0 10px 24px -12px oklch(0 0 0 / 0.7);
}
.vb-inlay { border: 1px solid oklch(0.8 0.12 82 / 0.35); }
.vb-bubble { background: var(--vb-parch); color: var(--vb-ink); box-shadow: 0 8px 22px -10px oklch(0 0 0 / 0.7); }
.vb-bubble-tail { position: absolute; top: 28px; inset-inline-start: -9px; width: 18px; height: 18px; background: var(--vb-parch); transform: rotate(45deg); border-radius: 3px; }
.vb-ruled { background-image: repeating-linear-gradient(180deg, transparent 0 51px, oklch(0.8 0.12 82 / 0.1) 51px 52px); }
.vb-fade-b { mask-image: linear-gradient(180deg, #000 70%, transparent); }
.vb-pennant { clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%); }
.vb-press { transition: transform 160ms var(--vb-ease), background-color 160ms ease; }
.vb-press:active { transform: scale(0.97); }
.vb-judge .vb-eyes { transform-box: fill-box; transform-origin: center; animation: vb-blink 5.2s infinite; }
.vb-judge .vb-gavel { transform-box: view-box; transform-origin: 214px 206px; transform: rotate(-32deg); }
.vb-judge[data-bang="true"] .vb-gavel { animation: vb-bang 1.1s var(--vb-ease) 2; }
.vb-judge[data-bang="true"] .vb-shock { animation: vb-shock 1.1s ease-out 2; }
.vb-judge .vb-shock { opacity: 0; transform-box: fill-box; transform-origin: center; }
.vb-judge[data-mood="thinking"] .vb-pupils { animation: vb-scan 2.4s ease-in-out infinite; }
.vb-judge[data-mood="asleep"] .vb-z { animation: vb-z 2.6s ease-out infinite; }
.vb-flash { position: fixed; inset: 0; pointer-events: none; z-index: 40; background: var(--vb-parch); opacity: 0; animation: vb-flash 700ms ease-out 1; }
.vb-stamp { animation: vb-stamp 420ms var(--vb-ease) both; }
.vb-drop { animation: vb-drop 700ms cubic-bezier(0.34, 1.3, 0.64, 1) both; }
.vb-melt { animation: vb-melt 1s ease-out infinite; }
@keyframes vb-blink { 0%, 94%, 100% { transform: scaleY(1); } 96% { transform: scaleY(0.1); } }
@keyframes vb-bang { 0% { transform: rotate(-32deg); } 28% { transform: rotate(-58deg); } 42% { transform: rotate(14deg); } 60% { transform: rotate(4deg); } 100% { transform: rotate(-32deg); } }
@keyframes vb-shock { 0%, 38% { opacity: 0; transform: scale(0.6); } 44% { opacity: 1; } 80% { opacity: 0; transform: scale(1.6); } 100% { opacity: 0; } }
@keyframes vb-scan { 0%, 100% { transform: translate(-3px, -2px); } 50% { transform: translate(3px, -3px); } }
@keyframes vb-z { 0% { opacity: 0; transform: translate(0, 4px); } 30% { opacity: 1; } 100% { opacity: 0; transform: translate(8px, -14px); } }
@keyframes vb-flash { 0% { opacity: 0; } 12% { opacity: 0.55; } 100% { opacity: 0; } }
@keyframes vb-stamp { 0% { opacity: 0; transform: scale(1.5) rotate(-6deg); } 100% { opacity: 1; transform: scale(1) rotate(-4deg); } }
@keyframes vb-drop { 0% { transform: translateY(-110%); } 100% { transform: translateY(0); } }
@keyframes vb-melt { 0% { transform: translateY(-2px); opacity: 1; } 100% { transform: translateY(4px); opacity: 0.2; } }
@media (prefers-reduced-motion: reduce) {
  .vb-judge .vb-eyes, .vb-judge .vb-gavel, .vb-judge .vb-shock, .vb-judge .vb-pupils, .vb-judge .vb-z,
  .vb-stamp, .vb-drop, .vb-melt { animation: none !important; }
  .vb-flash { display: none; }
  .vb-stamp { transform: rotate(-4deg); }
}
`;

/* --------------------------------------------------------------- helpers */

type Mood = "idle" | "thinking" | "delighted" | "appalled" | "stern" | "asleep";

const HOUSE_COLOR: Record<House, string> = {
  gold: "var(--vb-gold)",
  indigo: "var(--vb-indigo)",
};
const HOUSE_TEXT: Record<House, string> = {
  gold: "var(--vb-gold)",
  indigo: "var(--vb-indigo-hi)",
};

function houseName(c: Copy, h: House) {
  return h === "gold" ? c.gold : c.indigo;
}

function initials(name: string | null) {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

type Scene = {
  loading: boolean;
  empty: boolean;
  mood: Mood;
  bang: boolean;
  crowned: boolean;
  bubbleTitle: string | null;
  bubble: string;
  verdict: Verdict | null;
  winner: House | null;
};

function readScene(p: VariantProps, c: Copy): Scene {
  const loading = p.throne === null;
  const empty = !!p.throne && !p.throne.champion_name;
  const v = p.phase === "result" ? p.verdict : null;
  const winner = p.buzzer
    ? (p.throne?.champion_house ?? p.rounds[0]?.winner_house ?? null)
    : null;
  const base: Scene = {
    loading,
    empty,
    mood: "idle",
    bang: false,
    crowned: false,
    bubbleTitle: null,
    bubble: "",
    verdict: v,
    winner,
  };
  if (loading) return { ...base, bubble: `${c.assembling}…` };
  if (p.buzzer)
    return {
      ...base,
      mood: "delighted",
      bang: true,
      bubbleTitle: c.roundOver,
      bubble: winner
        ? `${c.house} ${houseName(c, winner)} ${c.wins}.`
        : c.nobody,
    };
  if (p.phase === "judging")
    return { ...base, mood: "thinking", bubble: p.t.judging };
  if (v?.kind === "verdict" && v.crowned)
    return {
      ...base,
      mood: "delighted",
      bang: true,
      crowned: true,
      bubbleTitle: c.newChampion,
      bubble: v.joke,
    };
  if (v?.kind === "verdict")
    return {
      ...base,
      mood: "appalled",
      bubbleTitle: p.t.notEnough,
      bubble: v.joke,
    };
  if (v?.kind === "rejected")
    return {
      ...base,
      mood: "stern",
      bubbleTitle: p.t.rejected,
      bubble: v.joke,
    };
  if (v?.kind === "recess")
    return { ...base, mood: "asleep", bubble: p.t.recess };
  if (v?.kind === "slow") return { ...base, mood: "stern", bubble: p.t.slow };
  if (empty) return { ...base, bubble: c.emptyLine };
  return {
    ...base,
    bubble: p.throne?.champion_joke ?? p.throne?.champion_label ?? "",
  };
}

/* ----------------------------------------------------------------- Judge */

const BROWS: Record<Mood, [string, string]> = {
  idle: ["M100 96 Q113 92 124 96", "M136 96 Q147 92 160 96"],
  thinking: ["M100 98 Q113 96 124 99", "M136 90 Q147 82 160 88"],
  delighted: ["M100 92 Q113 84 124 92", "M136 92 Q147 84 160 92"],
  appalled: ["M100 86 Q113 76 124 84", "M136 84 Q147 76 160 86"],
  stern: ["M100 92 Q114 94 125 102", "M135 102 Q146 94 160 92"],
  asleep: ["M100 100 Q113 98 124 100", "M136 100 Q147 98 160 100"],
};

function Judge({
  mood,
  bang,
  className,
  title,
}: {
  mood: Mood;
  bang: boolean;
  className?: string;
  title: string;
}) {
  const reduce = useReducedMotion();
  const wig = "oklch(0.93 0.015 85)";
  const wigLine = "oklch(0.72 0.03 70)";
  const skin = "oklch(0.8 0.06 58)";
  const ink = "oklch(0.21 0.03 40)";
  const topCurls = [200, 222, 245, 270, 295, 318, 340];
  const sideCurls = [118, 140, 162, 184];
  const openEyes =
    mood === "idle" ||
    mood === "thinking" ||
    mood === "appalled" ||
    mood === "stern";
  const eyeRy = mood === "appalled" ? 12 : mood === "stern" ? 7 : 10;
  const pupilR = mood === "appalled" ? 2.6 : 4.2;
  return (
    <svg
      viewBox="0 0 260 240"
      role="img"
      aria-label={title}
      className={cn("vb-judge overflow-visible", className)}
      data-mood={mood}
      data-bang={bang}
    >
      {/* robe */}
      <path
        d="M24 240 C34 198 78 182 130 182 C182 182 226 198 236 240 Z"
        fill="oklch(0.22 0.06 22)"
      />
      <path
        d="M24 240 C34 198 78 182 130 182 C182 182 226 198 236 240"
        fill="none"
        stroke="var(--vb-brass)"
        strokeOpacity="0.5"
        strokeWidth="2"
      />
      <path
        d="M116 182 L130 196 L144 182 L140 222 L130 214 L120 222 Z"
        fill="oklch(0.96 0.01 85)"
      />
      {/* wig: side lappets and crown of curls */}
      {sideCurls.map((y) => (
        <g key={y}>
          <circle
            cx={76}
            cy={y}
            r={15}
            fill={wig}
            stroke={wigLine}
            strokeWidth={1.5}
          />
          <circle
            cx={184}
            cy={y}
            r={15}
            fill={wig}
            stroke={wigLine}
            strokeWidth={1.5}
          />
        </g>
      ))}
      {topCurls.map((a) => {
        const r = (a * Math.PI) / 180;
        return (
          <circle
            key={a}
            cx={130 + Math.cos(r) * 52}
            cy={104 + Math.sin(r) * 50}
            r={18}
            fill={wig}
            stroke={wigLine}
            strokeWidth={1.5}
          />
        );
      })}
      {/* face */}
      <ellipse cx={130} cy={118} rx={40} ry={47} fill={skin} />
      <path
        d="M92 92 Q130 62 168 92 Q150 80 130 80 Q110 80 92 92 Z"
        fill={wig}
        stroke={wigLine}
        strokeWidth={1.5}
      />
      {/* crown */}
      <path
        d="M106 54 L101 26 L118 40 L130 18 L142 40 L159 26 L154 54 Z"
        fill="var(--vb-brass)"
        stroke="oklch(0.55 0.09 70)"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <circle cx={130} cy={44} r={3.5} fill="var(--vb-blood)" />
      <circle cx={116} cy={47} r={2.5} fill="var(--vb-indigo)" />
      <circle cx={144} cy={47} r={2.5} fill="var(--vb-indigo)" />
      {/* brows (morph between moods) */}
      {BROWS[mood].map((d, i) => (
        <motion.path
          key={i === 0 ? "l" : "r"}
          initial={false}
          animate={{ d }}
          transition={{ duration: reduce ? 0 : 0.25, ease: [0.23, 1, 0.32, 1] }}
          fill="none"
          stroke={ink}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
      ))}
      {/* eyes */}
      {openEyes ? (
        <g className="vb-eyes">
          <ellipse
            cx={113}
            cy={112}
            rx={9}
            ry={eyeRy}
            fill="oklch(0.98 0.005 85)"
          />
          <ellipse
            cx={147}
            cy={112}
            rx={9}
            ry={eyeRy}
            fill="oklch(0.98 0.005 85)"
          />
          <g className="vb-pupils">
            <circle cx={113} cy={113} r={pupilR} fill={ink} />
            <circle cx={147} cy={113} r={pupilR} fill={ink} />
          </g>
        </g>
      ) : mood === "delighted" ? (
        <g fill="none" stroke={ink} strokeWidth={3.5} strokeLinecap="round">
          <path d="M104 115 Q113 104 122 115" />
          <path d="M138 115 Q147 104 156 115" />
        </g>
      ) : (
        <g fill="none" stroke={ink} strokeWidth={3} strokeLinecap="round">
          <path d="M104 112 Q113 118 122 112" />
          <path d="M138 112 Q147 118 156 112" />
        </g>
      )}
      {mood === "delighted" && (
        <g fill="oklch(0.66 0.14 25 / 0.35)">
          <circle cx={104} cy={130} r={7} />
          <circle cx={156} cy={130} r={7} />
        </g>
      )}
      {/* nose */}
      <path
        d="M130 116 Q126 128 131 131"
        fill="none"
        stroke="oklch(0.6 0.07 50)"
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      {/* mouth */}
      {mood === "delighted" ? (
        <path d="M114 140 Q130 160 146 140 Z" fill="oklch(0.3 0.09 24)" />
      ) : mood === "appalled" ? (
        <ellipse cx={130} cy={146} rx={6} ry={8} fill="oklch(0.3 0.09 24)" />
      ) : mood === "stern" ? (
        <path
          d="M117 148 Q130 139 143 148"
          fill="none"
          stroke={ink}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      ) : mood === "thinking" ? (
        <path
          d="M120 145 Q126 141 132 145 T142 143"
          fill="none"
          stroke={ink}
          strokeWidth={3}
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M119 143 Q130 147 141 143"
          fill="none"
          stroke={ink}
          strokeWidth={3}
          strokeLinecap="round"
        />
      )}
      {mood === "asleep" && (
        <text
          className="vb-z"
          x={176}
          y={70}
          fill="var(--vb-parch)"
          fontSize={22}
          fontFamily="var(--vb-display)"
        >
          z
        </text>
      )}
      {/* gavel hand */}
      <circle
        className="vb-shock"
        cx={176}
        cy={214}
        r={16}
        fill="none"
        stroke="var(--vb-brass)"
        strokeWidth={3}
      />
      <g className="vb-gavel">
        <rect
          x={210}
          y={150}
          width={7}
          height={60}
          rx={3}
          fill="oklch(0.45 0.07 45)"
        />
        <rect
          x={192}
          y={136}
          width={44}
          height={20}
          rx={5}
          fill="oklch(0.38 0.07 40)"
        />
        <rect x={192} y={142} width={44} height={4} fill="var(--vb-brass)" />
        <circle cx={214} cy={208} r={10} fill={skin} />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------ fragments */

function SpeechBubble({
  title,
  text,
  tone,
  className,
}: {
  title: string | null;
  text: string;
  tone: "plain" | "win" | "objection";
  className?: string;
}) {
  return (
    <div
      className={cn("vb-bubble relative rounded-xl px-4 py-3", className)}
      aria-live="polite"
    >
      <span className="vb-bubble-tail" aria-hidden />
      {title && (
        <p
          className={cn(
            "vb-display relative mb-1 text-[22px] uppercase",
            tone === "objection" && "text-[oklch(0.45_0.17_27)]",
            tone === "win" && "text-[oklch(0.42_0.1_70)]",
          )}
        >
          {title}
        </p>
      )}
      <p className="relative text-[15px] leading-snug text-balance">
        {title || !text.endsWith("…") ? (
          <>
            “<bdi>{text}</bdi>”
          </>
        ) : (
          text
        )}
      </p>
    </div>
  );
}

function HouseChip({ house, c }: { house: House; c: Copy }) {
  return (
    <Badge
      variant="outline"
      className="h-6 gap-1.5 border-current/40 px-2 text-[13px]"
      style={{ color: HOUSE_TEXT[house] }}
    >
      <span
        aria-hidden
        className="size-2 rounded-full"
        style={{ background: HOUSE_COLOR[house] }}
      />
      {c.house} {houseName(c, house)}
    </Badge>
  );
}

function Countdown({
  secondsLeft,
  c,
  size,
}: {
  secondsLeft: number | null;
  c: Copy;
  size: "sm" | "lg";
}) {
  const s = secondsLeft ?? 45;
  const urgent = secondsLeft !== null && secondsLeft <= 10;
  if (size === "sm")
    return (
      <div
        className="flex items-baseline gap-0.5"
        style={{ color: urgent ? "var(--vb-blood)" : "var(--vb-parch)" }}
        role="timer"
        aria-label={`${s} ${c.secs}`}
      >
        <span className="vb-display vb-num text-[40px]">
          {secondsLeft === null ? "--" : s}
        </span>
        <span className="text-[13px] text-(--vb-parch-2)">{c.secs}</span>
      </div>
    );
  const r = 64;
  const len = 2 * Math.PI * r;
  return (
    <div
      className="relative grid size-44 place-items-center"
      role="timer"
      aria-label={`${s} ${c.secs}`}
    >
      <svg
        viewBox="0 0 160 160"
        className="absolute inset-0 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={80}
          cy={80}
          r={r}
          fill="none"
          stroke="oklch(0.8 0.12 82 / 0.15)"
          strokeWidth={8}
        />
        <circle
          cx={80}
          cy={80}
          r={r}
          fill="none"
          stroke={urgent ? "var(--vb-blood)" : "var(--vb-brass)"}
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray={len}
          strokeDashoffset={len * (1 - s / 45)}
          style={{ transition: "stroke-dashoffset 1s linear" }}
        />
      </svg>
      <span
        className="vb-display vb-num text-[84px]"
        style={{ color: urgent ? "var(--vb-blood)" : "var(--vb-parch)" }}
      >
        {secondsLeft === null ? "--" : s}
      </span>
    </div>
  );
}

function Photo({
  src,
  alt,
  className,
}: {
  src: string | null;
  alt: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-md bg-(--vb-night) ring-1 ring-(--vb-brass)/30",
        className,
      )}
    >
      {src ? (
        // biome-ignore lint/performance/noImgElement: blob/object URLs and remote champion photos
        <img src={src} alt={alt} className="size-full object-cover" />
      ) : (
        <div className="grid size-full place-items-center text-(--vb-brass-dim)">
          <Crown className="size-1/3" aria-hidden />
        </div>
      )}
    </div>
  );
}

/** Champion on the throne, or the player's own exhibit after a verdict. */
function EvidenceCard({
  p,
  c,
  scene,
  big,
}: {
  p: VariantProps;
  c: Copy;
  scene: Scene;
  big?: boolean;
}) {
  const th = p.throne;
  const v = scene.verdict;
  const photo = big ? "size-36" : "size-20";
  const scoreSize = big ? "text-[96px]" : "text-[52px]";

  if (scene.loading)
    return (
      <Card className="vb-wood flex-row items-center gap-4 px-4 ring-0">
        <Skeleton className={cn(photo, "bg-(--vb-parch)/10")} />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-5 w-2/3 bg-(--vb-parch)/10" />
          <Skeleton className="h-4 w-1/2 bg-(--vb-parch)/10" />
        </div>
        <Skeleton className="h-12 w-14 bg-(--vb-parch)/10" />
      </Card>
    );

  // Player's own exhibit: judging or any verdict.
  if (p.phase !== "idle") {
    const needed =
      v?.kind === "verdict" ? v.championScore + 3 : p.effective + 3;
    const objection = v?.kind === "rejected";
    const dim = v?.kind === "recess" || v?.kind === "slow";
    return (
      <Card className="vb-wood relative flex-row items-center gap-4 px-4 ring-0">
        {scene.crowned && (
          <BorderBeam
            size={big ? 160 : 90}
            duration={4}
            colorFrom="var(--vb-brass)"
            colorTo="var(--vb-parch)"
            borderWidth={2}
          />
        )}
        <div className="relative">
          <Photo
            src={p.preview}
            alt={c.yourExhibit}
            className={cn(photo, dim && "opacity-40 grayscale")}
          />
          {objection && (
            <span className="vb-stamp vb-display absolute inset-x-[-6px] top-1/2 -translate-y-1/2 rounded-sm border-2 border-(--vb-blood) bg-(--vb-night)/80 py-0.5 text-center text-[18px] uppercase text-(--vb-blood)">
              {p.t.rejected}
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-[13px] text-(--vb-parch-2)">{c.yourExhibit}</p>
          <p
            className={cn(
              "vb-display line-clamp-2 break-words",
              big ? "text-[40px]" : "text-[24px]",
            )}
          >
            {v?.kind === "verdict"
              ? v.label
              : p.phase === "judging"
                ? c.review
                : v?.kind === "rejected"
                  ? c.inadmissible
                  : v?.kind === "recess"
                    ? c.recessShort
                    : c.tooFast}
          </p>
          {v?.kind === "verdict" && !v.crowned && (
            <p className="vb-num text-[14px] text-(--vb-parch-2)">
              {c.needed} {needed} · {c.shortBy}{" "}
              {Math.max(0, needed - v.finalScore)}
            </p>
          )}
          {v?.kind === "verdict" && v.crowned && (
            <p className="flex items-center gap-1.5 text-[14px] text-(--vb-brass)">
              <Crown className="size-4" aria-hidden />
              {c.newChampion}
            </p>
          )}
        </div>
        <div className="flex flex-col items-end text-end">
          {v?.kind === "verdict" ? (
            <NumberTicker
              value={v.finalScore}
              className={cn(
                "vb-display vb-num tracking-normal",
                scoreSize,
                v.crowned ? "text-(--vb-brass)" : "text-(--vb-parch)",
              )}
            />
          ) : p.phase === "judging" ? (
            <Hourglass
              className="vb-melt size-10 text-(--vb-brass)"
              aria-hidden
            />
          ) : v?.kind === "recess" ? (
            <Moon className="size-10 text-(--vb-parch-2)" aria-hidden />
          ) : (
            <ShieldAlert className="size-10 text-(--vb-blood)" aria-hidden />
          )}
          {v?.kind === "verdict" && (
            <span className="text-[13px] text-(--vb-parch-2)">{c.yours}</span>
          )}
        </div>
      </Card>
    );
  }

  if (!th || scene.empty)
    return (
      <Card className="flex-row items-center gap-4 border border-dashed border-(--vb-brass)/40 bg-transparent px-4 ring-0">
        <Photo src={null} alt="" className={cn(photo, "bg-transparent")} />
        <div className="flex flex-1 flex-col gap-1">
          <p className={cn("vb-display", big ? "text-[40px]" : "text-[26px]")}>
            {p.t.empty}
          </p>
          <p className="text-[14px] text-(--vb-parch-2)">{c.firstWins}</p>
        </div>
        <div className="flex flex-col items-end text-end">
          <span
            className={cn("vb-display vb-num text-(--vb-parch-2)", scoreSize)}
          >
            0
          </span>
          <span className="text-[13px] text-(--vb-parch-2)">{c.anyValid}</span>
        </div>
      </Card>
    );

  return (
    <Card className="vb-wood flex-row items-center gap-4 px-4 ring-0">
      <div className="relative">
        <Photo
          src={th.champion_image_url}
          alt={th.champion_label}
          className={photo}
        />
        <span className="absolute -bottom-2 inset-x-1 rounded-sm bg-(--vb-parch) py-0.5 text-center text-[13px] font-medium text-(--vb-ink)">
          {c.exhibit}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p
          className={cn(
            "vb-display line-clamp-2 break-words",
            big ? "text-[44px]" : "text-[24px]",
          )}
        >
          {th.champion_label}
        </p>
        <p className="truncate text-[14px] text-(--vb-parch-2)">
          <Crown
            className="me-1 inline size-3.5 align-[-2px] text-(--vb-brass)"
            aria-hidden
          />
          <bdi>{th.champion_name}</bdi>
        </p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {th.champion_house && <HouseChip house={th.champion_house} c={c} />}
          <span className="vb-num text-[13px] text-(--vb-parch-2)">
            {th.defences} {p.t.defences}
          </span>
        </div>
      </div>
      <div className="flex flex-col items-end text-end">
        <span className={cn("vb-display vb-num", scoreSize)}>
          {p.effective}
        </span>
        <span className="flex items-center gap-1 text-[13px] text-(--vb-parch-2)">
          <Droplet
            className="vb-melt size-3 fill-(--vb-brass) text-(--vb-brass)"
            aria-hidden
          />
          {c.melting}
        </span>
        <span className="vb-num mt-1 rounded-sm bg-(--vb-brass) px-1.5 text-[14px] font-medium text-(--vb-ink)">
          {c.beat} {p.effective + 3}
        </span>
      </div>
    </Card>
  );
}

function TranscriptRow({ ch, c }: { ch: Challenge; c: Copy }) {
  return (
    <div className="flex h-[52px] w-full items-center gap-3">
      <Avatar className="size-9">
        <AvatarFallback
          className="text-[13px] font-medium text-(--vb-ink)"
          style={{
            background: ch.house ? HOUSE_COLOR[ch.house] : "var(--vb-parch-2)",
          }}
        >
          {initials(ch.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-medium">
          <bdi>{ch.name}</bdi>{" "}
          <span className="font-normal text-(--vb-parch-2)">
            {c.on} <bdi>{ch.label}</bdi>
          </span>
        </p>
        {ch.joke && (
          <p className="truncate text-[13px] text-(--vb-parch-2)">
            “<bdi>{ch.joke}</bdi>”
          </p>
        )}
      </div>
      {ch.crowned && (
        <Crown
          className="size-4 shrink-0 text-(--vb-brass)"
          aria-label={c.newChampion}
        />
      )}
      <span
        className={cn(
          "vb-display vb-num w-10 shrink-0 text-end text-[26px]",
          ch.crowned ? "text-(--vb-brass)" : "text-(--vb-parch)",
        )}
      >
        {ch.score}
      </span>
    </div>
  );
}

function Transcript({
  feed,
  c,
  className,
}: {
  feed: Challenge[];
  c: Copy;
  className?: string;
}) {
  if (!feed.length)
    return (
      <p className={cn("py-4 text-[14px] text-(--vb-parch-2)", className)}>
        {c.noCases}
      </p>
    );
  return (
    <AnimatedList delay={350} className={cn("gap-0", className)}>
      {[...feed].reverse().map((ch) => (
        <TranscriptRow key={ch.id} ch={ch} c={c} />
      ))}
    </AnimatedList>
  );
}

function LocaleSwitch({ p }: { p: VariantProps; c: Copy }) {
  return (
    <LocaleMenu
      locale={p.locale}
      setLocale={p.setLocale}
      className="text-(--vb-parch)"
    />
  );
}

function Rules({ c }: { c: Copy }) {
  return (
    <ol className="flex flex-col gap-3">
      {[c.rule1, c.rule2, c.rule3].map((r, i) => (
        <li key={r} className="flex gap-3 text-[15px] leading-snug">
          <span className="vb-display vb-num grid size-7 shrink-0 place-items-center rounded-full bg-(--vb-brass) text-[17px] text-(--vb-ink)">
            {i + 1}
          </span>
          <span>{r}</span>
        </li>
      ))}
    </ol>
  );
}

function MeLine({ p, c }: { p: VariantProps; c: Copy }) {
  if (!p.me)
    return <p className="text-[15px] text-(--vb-parch-2)">{c.clerk}…</p>;
  return (
    <div className="flex flex-wrap items-center gap-2 text-[15px]">
      <span className="text-(--vb-parch-2)">{c.youAre}</span>
      <span
        className="vb-display text-[26px]"
        style={{ color: HOUSE_TEXT[p.me.house] }}
      >
        <bdi>{p.me.name}</bdi>
      </span>
      <HouseChip house={p.me.house} c={c} />
    </div>
  );
}

function CourtMenu({
  p,
  c,
  scope,
}: {
  p: VariantProps;
  c: Copy;
  scope: string;
}) {
  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="vb-press size-11 text-(--vb-brass) hover:bg-(--vb-brass)/10"
            aria-label={c.menu}
          />
        }
      >
        <Ellipsis />
      </SheetTrigger>
      <SheetContent
        side="bottom"
        dir={p.rtl ? "rtl" : "ltr"}
        className={cn(
          scope,
          "vb-room gap-5 rounded-t-2xl border-(--vb-brass)/30 px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:mx-auto lg:max-w-lg",
        )}
      >
        <SheetHeader className="px-0">
          <SheetTitle className="vb-display text-[30px] text-(--vb-parch)">
            {c.menu}
          </SheetTitle>
          <SheetDescription className="sr-only">
            {c.rulesTitle}
          </SheetDescription>
        </SheetHeader>
        <MeLine p={p} c={c} />
        <div className="flex flex-col gap-3">
          <p className="text-[13px] text-(--vb-parch-2)">{c.rulesTitle}</p>
          <Rules c={c} />
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[14px] text-(--vb-parch-2)">{c.language}</p>
          <LocaleSwitch p={p} c={c} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

function PresentButton({
  p,
  c,
  className,
}: {
  p: VariantProps;
  c: Copy;
  className?: string;
}) {
  const judging = p.phase === "judging";
  return (
    <Button
      onClick={p.snap}
      disabled={judging || p.throne === null}
      className={cn(
        "vb-press vb-display h-16 w-full gap-3 rounded-xl bg-(--vb-brass) text-[26px] text-(--vb-ink) uppercase shadow-[0_10px_24px_-10px_oklch(0.8_0.12_82/0.6)] hover:bg-[oklch(0.85_0.12_84)] disabled:opacity-60",
        className,
      )}
    >
      {judging ? (
        <Hourglass data-icon="inline-start" className="size-6!" />
      ) : (
        <Aperture data-icon="inline-start" className="size-7!" />
      )}
      {judging ? p.t.judging : p.phase === "result" ? c.another : c.present}
    </Button>
  );
}

function Bench({ p, c, big }: { p: VariantProps; c: Copy; big?: boolean }) {
  const th = p.throne;
  const final = th?.law === "STRANGER";
  return (
    <div className="vb-wood relative flex items-center gap-3 rounded-xl px-4 py-3">
      <div
        className="vb-inlay pointer-events-none absolute inset-1.5 rounded-lg"
        aria-hidden
      />
      <div className="relative min-w-0 flex-1">
        <p className="text-[13px] text-(--vb-parch-2)">
          {th
            ? final
              ? c.finalLaw
              : `${c.lawOf} ${th.round_no}`
            : c.assembling}
        </p>
        {th ? (
          big ? (
            <div className="flex flex-col">
              <span
                lang="ar"
                dir="rtl"
                className="self-start text-[88px] leading-[1.1] text-(--vb-brass)"
                style={{ fontFamily: "var(--font-vb-display-ar)" }}
              >
                {lawName(th.law, "ar")}
              </span>
              <span
                lang="fr"
                className="vb-display text-[40px] uppercase text-(--vb-parch)"
                style={{ fontFamily: "var(--font-vb-display)" }}
              >
                {lawName(th.law, "fr")}
              </span>
            </div>
          ) : (
            <p className="vb-display truncate text-[46px] text-(--vb-brass)">
              {p.law}
            </p>
          )
        ) : (
          <Skeleton className="mt-1 h-10 w-40 bg-(--vb-parch)/10" />
        )}
      </div>
      {!big && <Countdown secondsLeft={p.secondsLeft} c={c} size="sm" />}
      {!big && (
        <Progress
          value={((p.secondsLeft ?? 45) / 45) * 100}
          aria-label={`${p.secondsLeft ?? 45} ${c.secs}`}
          className="absolute inset-x-4 bottom-1.5 [&_[data-slot=progress-indicator]]:transition-[width] [&_[data-slot=progress-indicator]]:duration-1000 [&_[data-slot=progress-indicator]]:ease-linear [&_[data-slot=progress-track]]:h-1 [&_[data-slot=progress-track]]:bg-(--vb-brass)/15"
        />
      )}
    </div>
  );
}

/* ----------------------------------------------------------- moments */

function Moments({ p, c, scene }: { p: VariantProps; c: Copy; scene: Scene }) {
  const v = scene.verdict;
  const crownKey =
    v?.kind === "verdict" && v.crowned ? `${v.label}-${v.finalScore}` : null;
  useEffect(() => {
    if (!crownKey) return;
    crownBurst(["#e5b85a", "#f3ead6", "#7b6be0"]);
  }, [crownKey]);
  return (
    <>
      {crownKey && <div key={crownKey} className="vb-flash" aria-hidden />}
      {p.buzzer && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center px-4">
          <output
            className="vb-pennant vb-drop flex w-full max-w-xl flex-col items-center gap-1 px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-14 text-center text-(--vb-ink) shadow-2xl"
            style={{
              background: scene.winner
                ? HOUSE_COLOR[scene.winner]
                : "var(--vb-parch-2)",
            }}
          >
            <Gavel className="size-7" aria-hidden />
            <p className="text-[14px] font-medium">{c.roundOver}</p>
            <p className="vb-display text-[44px] uppercase lg:text-[64px]">
              {scene.winner
                ? `${c.house} ${houseName(c, scene.winner)}`
                : c.nobody}
            </p>
            {scene.winner && (
              <p className="text-[16px] font-medium">{c.wins}</p>
            )}
            <p className="text-[14px]">{c.nextLaw}</p>
          </output>
        </div>
      )}
    </>
  );
}

function CrownedStamp({ c, className }: { c: Copy; className?: string }) {
  return (
    <p
      className={cn(
        "vb-stamp vb-display pointer-events-none rounded-md border-4 border-(--vb-brass) bg-(--vb-night)/85 px-4 py-1 text-center uppercase text-(--vb-brass) shadow-2xl",
        className,
      )}
    >
      {c.newChampion}
    </p>
  );
}

/* ------------------------------------------------------------- layouts */

function PhoneCourt({
  p,
  c,
  scene,
  scope,
}: {
  p: VariantProps;
  c: Copy;
  scene: Scene;
  scope: string;
}) {
  const tone =
    scene.crowned || p.buzzer
      ? "win"
      : scene.mood === "stern"
        ? "objection"
        : "plain";
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col lg:hidden">
      <header className="flex h-14 items-center justify-between gap-3 px-4 pt-[env(safe-area-inset-top)]">
        <Logo locale={p.locale} className="text-[15px] text-(--vb-parch)" />
        <CourtMenu p={p} c={c} scope={scope} />
      </header>

      <section className="relative flex flex-col gap-3 px-4">
        <div className="relative flex items-start gap-2">
          {scene.crowned && (
            <CrownedStamp
              c={c}
              className="absolute inset-x-6 bottom-0 z-20 text-[36px]"
            />
          )}
          <Judge
            mood={scene.mood}
            bang={scene.bang}
            title={c.session}
            className={cn("w-[60%] shrink-0", scene.loading && "opacity-50")}
          />
          <SpeechBubble
            title={scene.bubbleTitle}
            text={scene.bubble}
            tone={tone}
            className="z-10 -ms-6 mt-4 flex-1"
          />
        </div>
        <Bench p={p} c={c} />
      </section>

      <section className="px-4 pt-4" aria-label={c.throneNow}>
        <EvidenceCard p={p} c={c} scene={scene} />
        {p.phase !== "idle" && p.throne?.champion_name && (
          <p className="vb-num mt-2 truncate px-1 text-[13px] text-(--vb-parch-2)">
            {c.throneNow}: {p.throne.champion_label} · {p.effective}
          </p>
        )}
      </section>

      <section
        className="flex min-h-0 flex-1 flex-col px-4 pt-5 pb-40"
        aria-label={c.record}
      >
        <h2 className="mb-1 flex items-center gap-2 text-[13px] text-(--vb-parch-2)">
          <Gavel className="size-3.5" aria-hidden />
          {c.record}
        </h2>
        {scene.loading ? (
          <div className="flex flex-col gap-3 pt-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-10 w-full bg-(--vb-parch)/8" />
            ))}
          </div>
        ) : (
          <Transcript
            feed={p.feed}
            c={c}
            className="vb-ruled vb-fade-b max-h-[260px] overflow-hidden"
          />
        )}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 bg-linear-to-t from-(--vb-night) from-60% to-transparent px-4 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto flex max-w-[480px] flex-col gap-2">
          <PresentButton p={p} c={c} />
          <p className="text-center text-[13px] text-(--vb-parch-2)">
            {c.every8}
          </p>
        </div>
      </div>
    </div>
  );
}

function HouseBench({
  p,
  c,
  house,
}: {
  p: VariantProps;
  c: Copy;
  house: House;
}) {
  const th = p.throne;
  const wins = house === "gold" ? (th?.gold_wins ?? 0) : (th?.indigo_wins ?? 0);
  const holds = th?.champion_house === house;
  const mine = p.feed.filter((f) => f.house === house).slice(0, 6);
  return (
    <aside
      className="flex min-h-0 flex-col gap-5"
      aria-label={`${c.house} ${houseName(c, house)}`}
    >
      <div
        className={cn(
          "vb-pennant mx-auto flex w-[78%] flex-col items-center gap-1 px-4 pt-5 pb-12 text-center text-(--vb-ink) transition-transform duration-500",
          holds ? "translate-y-0" : "-translate-y-3 opacity-80",
        )}
        style={{ background: HOUSE_COLOR[house] }}
      >
        <p className="text-[14px] font-medium">{c.house}</p>
        <p className="vb-display text-[56px] uppercase">
          {houseName(c, house)}
        </p>
        <p className="vb-num text-[16px] font-medium">
          {c.rounds}: {wins}
        </p>
        {holds && (
          <p className="mt-1 flex items-center gap-1 rounded-full bg-(--vb-ink) px-3 py-1 text-[13px] text-(--vb-brass)">
            <Crown className="size-3.5" aria-hidden />
            {c.holds}
          </p>
        )}
      </div>
      <div className="vb-ruled flex flex-col px-2">
        {mine.length ? (
          mine.map((ch) => <TranscriptRow key={ch.id} ch={ch} c={c} />)
        ) : (
          <p className="text-[14px] text-(--vb-parch-2)">{c.noCases}</p>
        )}
      </div>
    </aside>
  );
}

function StageCourt({
  p,
  c,
  scene,
  scope,
}: {
  p: VariantProps;
  c: Copy;
  scene: Scene;
  scope: string;
}) {
  const tone =
    scene.crowned || p.buzzer
      ? "win"
      : scene.mood === "stern"
        ? "objection"
        : "plain";
  const left: House = "gold";
  const right: House = "indigo";
  return (
    <div className="hidden h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden lg:grid">
      <header className="flex h-16 items-center justify-between px-8">
        <Logo locale={p.locale} className="text-[20px] text-(--vb-parch)" />
        <p className="vb-display text-[24px] uppercase text-(--vb-brass)">
          {c.session}
        </p>
        <CourtMenu p={p} c={c} scope={scope} />
      </header>

      <div className="grid min-h-0 grid-cols-[1fr_minmax(0,1.7fr)_1fr] gap-8 px-8">
        <HouseBench p={p} c={c} house={left} />

        <main className="flex min-h-0 flex-col gap-5">
          <div className="flex items-stretch gap-5">
            <div className="flex-1">
              <Bench p={p} c={c} big />
            </div>
            <div className="vb-wood grid place-items-center rounded-xl px-4">
              <Countdown secondsLeft={p.secondsLeft} c={c} size="lg" />
            </div>
          </div>
          <div className="relative flex items-start justify-center gap-4">
            <Judge
              mood={scene.mood}
              bang={scene.bang}
              title={c.session}
              className={cn(
                "h-[34vh] max-h-[340px] w-auto shrink-0",
                scene.loading && "opacity-50",
              )}
            />
            <SpeechBubble
              title={scene.bubbleTitle}
              text={scene.bubble}
              tone={tone}
              className="mt-8 max-w-[340px] flex-1 [&_p:last-child]:text-[20px]"
            />
            {scene.crowned && (
              <CrownedStamp
                c={c}
                className="absolute inset-x-[24%] -bottom-3 z-20 text-[44px]"
              />
            )}
          </div>
          <EvidenceCard p={p} c={c} scene={scene} big />
          <div className="flex items-center justify-center gap-4">
            <PresentButton
              p={p}
              c={c}
              className="h-14 w-auto px-8 text-[22px]"
            />
            <p className="max-w-[260px] text-[14px] text-(--vb-parch-2)">
              {c.phone}
            </p>
          </div>
        </main>

        <HouseBench p={p} c={c} house={right} />
      </div>

      <section
        className="border-t border-(--vb-brass)/20 bg-(--vb-night)/80"
        aria-label={c.record}
      >
        {p.feed.length ? (
          <div dir="ltr">
            <Marquee
              reverse={p.rtl}
              pauseOnHover
              className="py-3 [--duration:50s] [--gap:3rem]"
            >
              {p.feed.map((ch) => (
                <span
                  key={ch.id}
                  dir={p.rtl ? "rtl" : "ltr"}
                  className="flex items-center gap-2 text-[16px] whitespace-nowrap"
                >
                  <span
                    className="size-2 rounded-full"
                    style={{
                      background: ch.house
                        ? HOUSE_COLOR[ch.house]
                        : "var(--vb-parch-2)",
                    }}
                    aria-hidden
                  />
                  <bdi className="font-medium">{ch.name}</bdi>
                  <span className="text-(--vb-parch-2)">
                    {c.on} <bdi>{ch.label}</bdi>
                  </span>
                  <span
                    className={cn(
                      "vb-display vb-num text-[24px]",
                      ch.crowned && "text-(--vb-brass)",
                    )}
                  >
                    {ch.score}
                  </span>
                  {ch.crowned && (
                    <Crown className="size-4 text-(--vb-brass)" aria-hidden />
                  )}
                </span>
              ))}
            </Marquee>
          </div>
        ) : (
          <p className="py-4 text-center text-[15px] text-(--vb-parch-2)">
            {scene.loading ? `${c.assembling}…` : c.noCases}
          </p>
        )}
      </section>
    </div>
  );
}

function Intro({ p, c, scope }: { p: VariantProps; c: Copy; scope: string }) {
  return (
    <Dialog open={p.intro} onOpenChange={(open) => !open && p.dismissIntro()}>
      <DialogContent
        showCloseButton={false}
        dir={p.rtl ? "rtl" : "ltr"}
        className={cn(
          scope,
          "vb-room max-h-[92dvh] w-[calc(100%-2rem)] gap-5 overflow-y-auto rounded-2xl p-6 ring-(--vb-brass)/30 sm:max-w-md",
        )}
      >
        <div className="flex items-end gap-3">
          <Judge
            mood="delighted"
            bang={false}
            title={c.session}
            className="w-32 shrink-0"
          />
          <div className="vb-bubble relative mb-6 rounded-xl px-3 py-2 text-[15px]">
            <span className="vb-bubble-tail" aria-hidden />
            <span className="relative">{c.session}.</span>
          </div>
        </div>
        <DialogTitle className="vb-display text-[40px] text-(--vb-parch)">
          {c.rulesTitle}
        </DialogTitle>
        <DialogDescription className="sr-only">{c.rule1}</DialogDescription>
        <Rules c={c} />
        <div className="rounded-xl bg-(--vb-night)/60 p-4 ring-1 ring-(--vb-brass)/20">
          <MeLine p={p} c={c} />
        </div>
        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          <Button
            onClick={p.dismissIntro}
            className="vb-press vb-display h-14 rounded-xl sm:flex-1 bg-(--vb-brass) text-[24px] uppercase text-(--vb-ink) hover:bg-[oklch(0.85_0.12_84)]"
          >
            <Gavel data-icon="inline-start" className="size-6!" />
            {c.enter}
          </Button>
          <div className="self-center">
            <LocaleSwitch p={p} c={c} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------------------------------------------------------- root */

export function VariantB(props: VariantProps) {
  const c = COPY[props.locale];
  const scene = readScene(props, c);
  const scope = cn("vb", FONT_VARS, props.rtl && "vb-ar");
  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn(scope, "vb-room min-h-dvh")}
        dir={props.rtl ? "rtl" : "ltr"}
      >
        <style>{CSS}</style>
        <PhoneCourt p={props} c={c} scene={scene} scope={scope} />
        <StageCourt p={props} c={c} scene={scene} scope={scope} />
        <Moments p={props} c={c} scene={scene} />
        <Intro p={props} c={c} scope={scope} />
      </div>
    </MotionConfig>
  );
}
