"use client";
// PROTOTYPE variant A: "Portrait hall". Parchment, oxblood and ink; the Royal Judge is a wax-seal face.
// Phone: hung champion portrait, law ribbon, melting wax-seal score, brass shutter.
// Desktop (>=1024px): gallery wall with house banners, court clock and museum labels.

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Menu } from "lucide-react";
import { useReducedMotion } from "motion/react";
import {
  Aref_Ruqaa,
  Cormorant_Garamond,
  Inter,
  Noto_Naskh_Arabic,
} from "next/font/google";
import { type ReactNode, useEffect, useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/brand/logo";
import { AnimatedList } from "@/components/ui/animated-list";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { BorderBeam } from "@/components/ui/border-beam";
import { Card } from "@/components/ui/card";
import { crownBurst } from "@/components/ui/confetti";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Marquee } from "@/components/ui/marquee";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Progress } from "@/components/ui/progress";
import { Toaster } from "@/components/ui/sonner";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { type Locale, lawName } from "@/lib/i18n";
import type { Challenge, House } from "@/lib/supabase";
import type { VariantProps } from "./contract";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
});
const ruqaa = Aref_Ruqaa({ subsets: ["arabic"], weight: ["400", "700"] });
const inter = Inter({ subsets: ["latin"] });
const naskh = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
});

/* ---------------- copy ---------------- */

const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

const D = {
  en: {
    house: { gold: "House Gold", indigo: "House Indigo" },
    lawLine: (l: string) => `${cap(l)} wins`,
    round: (n: number) => `Round ${n}`,
    final: "Final law",
    beat: (n: number) => `Beat ${n} to take the throne`,
    anyObject: "Any real object takes the throne",
    melting: "Melting 1 point a second",
    idle: (label: string, need: number) =>
      `Beat “${label}”: ${need} or more, before it melts any further.`,
    emptyLine: "The throne is empty. Your first real object takes it.",
    assembling: "The court is assembling. One moment.",
    steps: [
      "Examining the exhibit",
      "Consulting the law",
      "Drafting the verdict",
    ],
    exhibit: "Your exhibit",
    holds: (h: string) => `${h} holds the throne`,
    dethroned: (name: string, score: number) => `${name} dethroned at ${score}`,
    against: "needed",
    inadmissible: "Inadmissible",
    snap: "Beat it",
    another: "Snap another",
    back: "Back to the throne",
    camera: "Open the camera",
    menu: "Court menu",
    youAre: "You are",
    of: (h: string) => `of ${h}`,
    drawing: "Drawing your title…",
    introTitle: "The court is in session",
    rules: [
      "Snap a real object. The Judge scores it 0–100 under the law.",
      "The champion’s score melts 1 point a second. Beat it by 3 to take the throne.",
      "45 seconds a round. The house on the throne at the buzzer wins it.",
    ],
    enter: "Enter the court",
    language: "Language",
    howItWorks: "How the court works",
    pastRounds: "Past rounds",
    noRounds: "No round has ended yet.",
    roundsWon: "rounds won",
    roundsWonBy: (h: string) => `Rounds won by ${h}`,
    you: "Your house",
    onThrone: "On the throne",
    recent: "Recent verdicts",
    noVerdicts: "No verdicts yet. The court awaits its first exhibit.",
    time: "Time",
    roundWon: (h: string, n: number) => `${h} wins round ${n}`,
    noWinner: "Nobody held the throne. No house scores.",
    nextLaw: "A new law is being drafted",
    phoneCta: "Snap from your phone to play",
    slowToast: "One photo every 8 seconds",
    by: "by",
    timeLeft: "seconds left",
  },
  fr: {
    house: { gold: "Maison Or", indigo: "Maison Indigo" },
    lawLine: (l: string) => `${cap(l)} gagne`,
    round: (n: number) => `Manche ${n}`,
    final: "Loi finale",
    beat: (n: number) => `Fais ${n} pour prendre le trône`,
    anyObject: "Le premier vrai objet prend le trône",
    melting: "Fond d’1 point par seconde",
    idle: (label: string, need: number) =>
      `Battez « ${label} » : ${need} ou plus, avant que ça fonde encore.`,
    emptyLine: "Le trône est vide. Ton premier vrai objet le prend.",
    assembling: "La cour se rassemble. Un instant.",
    steps: [
      "Examen de la pièce",
      "Consultation de la loi",
      "Rédaction du verdict",
    ],
    exhibit: "Ta pièce à conviction",
    holds: (h: string) => `${h} tient le trône`,
    dethroned: (name: string, score: number) => `${name} détrôné à ${score}`,
    against: "requis",
    inadmissible: "Irrecevable",
    snap: "Bats-le",
    another: "Encore une",
    back: "Retour au trône",
    camera: "Ouvrir l’appareil photo",
    menu: "Menu de la cour",
    youAre: "Tu es",
    of: (h: string) => `de la ${h}`,
    drawing: "Tirage de ton titre…",
    introTitle: "La cour est en séance",
    rules: [
      "Photographie un vrai objet. Le Juge le note de 0 à 100 selon la loi.",
      "Le score du champion fond d’1 point par seconde. Bats-le de 3 pour prendre le trône.",
      "45 secondes par manche. La maison sur le trône au buzzer la remporte.",
    ],
    enter: "Entrer à la cour",
    language: "Langue",
    howItWorks: "Les règles de la cour",
    pastRounds: "Manches passées",
    noRounds: "Aucune manche terminée.",
    roundsWon: "manches gagnées",
    roundsWonBy: (h: string) => `Manches gagnées par la ${h}`,
    you: "Ta maison",
    onThrone: "Sur le trône",
    recent: "Derniers verdicts",
    noVerdicts: "Aucun verdict. La cour attend sa première pièce.",
    time: "Temps !",
    roundWon: (h: string, n: number) => `La ${h} gagne la manche ${n}`,
    noWinner: "Personne sur le trône. Aucune maison ne marque.",
    nextLaw: "Une nouvelle loi se prépare",
    phoneCta: "Joue depuis ton téléphone",
    slowToast: "Une photo toutes les 8 secondes",
    by: "par",
    timeLeft: "secondes restantes",
  },
  ar: {
    house: { gold: "بيت الذهب", indigo: "بيت النيلي" },
    lawLine: (l: string) => `${l} يفوز`,
    round: (n: number) => `الجولة ${n}`,
    final: "القانون الأخير",
    beat: (n: number) => `سجّل ${n} لتأخذ العرش`,
    anyObject: "أول شيء حقيقي يأخذ العرش",
    melting: "يذوب نقطة كل ثانية",
    idle: (label: string, need: number) =>
      `تفوّق على «${label}»: ${need} أو أكثر، قبل أن يذوب أكثر.`,
    emptyLine: "العرش شاغر. أول شيء حقيقي تصوّره يأخذه.",
    assembling: "المحكمة تنعقد. لحظة واحدة.",
    steps: ["فحص الدليل", "مراجعة القانون", "صياغة الحكم"],
    exhibit: "دليلك",
    holds: (h: string) => `${h} يملك العرش`,
    dethroned: (name: string, score: number) => `خُلع ${name} عند ${score}`,
    against: "المطلوب",
    inadmissible: "غير مقبول",
    snap: "تحدَّه",
    another: "صوّر غيره",
    back: "عودة إلى العرش",
    camera: "افتح الكاميرا",
    menu: "قائمة المحكمة",
    youAre: "أنت",
    of: (h: string) => `من ${h}`,
    drawing: "نختار لقبك…",
    introTitle: "المحكمة منعقدة",
    rules: [
      "صوّر شيئًا حقيقيًا. يمنحه القاضي من 0 إلى 100 وفق القانون.",
      "نقاط البطل تذوب نقطة كل ثانية. تفوّق عليها بـ3 لتأخذ العرش.",
      "45 ثانية لكل جولة. البيت الذي يملك العرش عند الجرس يفوز بها.",
    ],
    enter: "ادخل المحكمة",
    language: "اللغة",
    howItWorks: "قواعد المحكمة",
    pastRounds: "الجولات السابقة",
    noRounds: "لم تنتهِ أي جولة بعد.",
    roundsWon: "جولات",
    roundsWonBy: (h: string) => `الجولات التي فاز بها ${h}`,
    you: "بيتك",
    onThrone: "على العرش",
    recent: "آخر الأحكام",
    noVerdicts: "لا أحكام بعد. المحكمة تنتظر أول دليل.",
    time: "انتهى الوقت",
    roundWon: (h: string, n: number) => `${h} يفوز بالجولة ${n}`,
    noWinner: "لم يملك أحد العرش. لا نقاط لأي بيت.",
    nextLaw: "قانون جديد قيد الصياغة",
    phoneCta: "العب من هاتفك",
    slowToast: "صورة واحدة كل 8 ثوانٍ",
    by: "بواسطة",
    timeLeft: "ثانية متبقية",
  },
};
type Dict = (typeof D)["en"];

/* ---------------- tokens + styles ---------------- */

const C = {
  paper: "#f1e8d6",
  paperDeep: "#e4d6bb",
  paperLight: "#f8f2e6",
  ink: "#1c1613",
  inkSoft: "#4b3f37",
  ox: "#6b1424",
  oxDeep: "#4a0c18",
  gold: "#a87a1e",
  goldInk: "#7a560e",
  indigo: "#2e3a7a",
};
const HOUSE = { gold: C.gold, indigo: C.indigo };
const HOUSE_INK = { gold: C.goldInk, indigo: C.indigo };

const CSS = `
body:has(.va-root) {
  --background: ${C.paper};
  --foreground: ${C.ink};
  --card: ${C.paperLight};
  --card-foreground: ${C.ink};
  --popover: ${C.paperLight};
  --popover-foreground: ${C.ink};
  --primary: ${C.ox};
  --primary-foreground: ${C.paper};
  --secondary: ${C.paperDeep};
  --secondary-foreground: ${C.ink};
  --muted: ${C.paperDeep};
  --muted-foreground: ${C.inkSoft};
  --accent: ${C.paperDeep};
  --accent-foreground: ${C.ink};
  --border: rgba(28, 22, 19, 0.2);
  --input: rgba(28, 22, 19, 0.2);
  --ring: ${C.ox};
  --radius: 0.25rem;
  --va-display: ${cormorant.style.fontFamily}, "Times New Roman", serif;
  --va-body: ${inter.style.fontFamily}, system-ui, sans-serif;
  --va-ease: cubic-bezier(0.23, 1, 0.32, 1);
  background: ${C.paper};
  color-scheme: light;
}
body:has(.va-root[dir="rtl"]) {
  --va-display: ${ruqaa.style.fontFamily}, serif;
  --va-body: ${naskh.style.fontFamily}, serif;
}
.va-root, .va-portal {
  font-family: var(--va-body);
  font-variant-numeric: lining-nums tabular-nums;
  color: ${C.ink};
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}
.va-root {
  min-height: 100dvh;
  background-color: ${C.paper};
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.35 0 0 0 0 0.25 0 0 0 0 0.15 0 0 0 0.08 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
}
.va-root ::selection, .va-portal ::selection { background: ${C.ox}; color: ${C.paper}; }
.va-root :focus-visible, .va-portal :focus-visible { outline: 2px solid ${C.ox}; outline-offset: 3px; }
.va-display { font-family: var(--va-display); text-wrap: balance; }
.va-it { font-style: italic; }
[dir="rtl"] .va-it { font-style: normal; }
.va-soft { color: ${C.inkSoft}; }
.va-num { font-family: ${cormorant.style.fontFamily}, serif; font-variant-numeric: lining-nums tabular-nums; }

.va-phone { display: block; }
.va-desk { display: none; }
@media (min-width: 1024px) {
  .va-phone { display: none; }
  .va-desk { display: grid; }
}

/* ---------- phone shell ---------- */
.va-main {
  width: 100%; max-width: 440px; margin-inline: auto; padding-inline: 20px;
  padding-top: max(env(safe-area-inset-top), 8px);
  padding-bottom: calc(env(safe-area-inset-bottom) + 132px);
}
.va-mast { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 52px; border-bottom: 1px solid ${C.ink}; }
.va-mast .va-logo { font-family: var(--va-display); font-size: 20px; font-weight: 600; }
.va-iconbtn {
  display: inline-grid; place-items: center; width: 44px; height: 44px; margin-inline-end: -10px;
  border-radius: 50%; color: ${C.ink}; background: transparent; border: 0; cursor: pointer;
  transition: background-color 160ms ease, transform 160ms var(--va-ease);
}
.va-iconbtn:active { transform: scale(0.94); }
@media (hover: hover) and (pointer: fine) { .va-iconbtn:hover { background: rgba(28,22,19,0.06); } }

.va-clockrow { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 10px; font-size: 13px; }
.va-clockrow .va-time { font-size: 22px; font-weight: 600; line-height: 1; }
.va-clockrow[data-low="true"] .va-time { color: ${C.ox}; }
.va-tally { display: inline-flex; align-items: center; gap: 10px; }
.va-tally span { display: inline-flex; align-items: center; gap: 5px; }
.va-swatch { width: 10px; height: 10px; border-radius: 2px; display: inline-block; }
.va-root [data-slot="progress"] { margin-top: 8px; }
.va-root [data-slot="progress-track"] { height: 3px; border-radius: 0; background: rgba(28,22,19,0.12); }
.va-root [data-slot="progress-indicator"] { background: ${C.ink}; transition: width 1s linear; }
.va-root [data-low="true"] + [data-slot="progress"] [data-slot="progress-indicator"] { background: ${C.ox}; }
.va-finaltag { color: ${C.ox}; font-weight: 600; }

/* law ribbon */
.va-ribbon {
  position: relative; margin-top: 18px; padding: 10px 40px 12px; text-align: center;
  background: ${C.ox}; color: ${C.paper};
  clip-path: polygon(0 0, 100% 0, calc(100% - 18px) 50%, 100% 100%, 0 100%, 18px 50%);
}
.va-ribbon h1 { font-size: 34px; font-weight: 600; font-style: italic; line-height: 1.05; }
[dir="rtl"] .va-ribbon h1 { font-style: normal; font-weight: 700; font-size: 32px; line-height: 1.35; }
.va-ribbon[data-final="true"] { background: ${C.ink}; }
.va-ribbon-skel { height: 58px; background: ${C.paperDeep}; }

/* portrait */
.va-portrait { position: relative; margin-inline: auto; width: 100%; }
.va-cord { display: block; width: 100%; height: auto; color: ${C.ink}; }
.va-frame {
  position: relative; border: 1px solid ${C.ink}; padding: 7px; background: ${C.paperLight};
  box-shadow: 0 14px 28px -16px rgba(40, 22, 12, 0.55), 0 2px 4px rgba(40, 22, 12, 0.12);
}
.va-mat { border: 1px solid rgba(28,22,19,0.2); padding: 9px; }
.va-canvas { container-type: inline-size; position: relative; aspect-ratio: 4 / 5; overflow: hidden; background: ${C.paperDeep}; }
.va-canvas > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.va-canvas[data-dim="true"] > img { filter: grayscale(0.7) contrast(0.9); opacity: 0.85; }
.va-engraved { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 10px; padding: 16px; text-align: center; color: ${C.inkSoft}; }
.va-engraved p { font-size: 26px; font-weight: 600; line-height: 1.1; }
[dir="rtl"] .va-engraved p { line-height: 1.5; }

.va-placard { margin-top: 14px; text-align: center; }
.va-placard h2 { font-size: 26px; font-weight: 600; line-height: 1.1; }
[dir="rtl"] .va-placard h2 { line-height: 1.5; font-size: 25px; }
.va-byline { margin-top: 4px; font-size: 14px; color: ${C.inkSoft}; display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: center; }

/* wax seal */
.va-wax { position: relative; width: var(--s); height: var(--s); flex: none; }
.va-wax > svg { position: absolute; inset: 0; width: 100%; height: 100%; filter: drop-shadow(0 4px 5px rgba(60,10,20,0.35)); }
.va-wax-num {
  position: absolute; inset: 0; display: grid; place-items: center;
  font-size: calc(var(--s) * 0.4); font-weight: 600; line-height: 1; color: #f4dccb; letter-spacing: -0.02em;
  text-shadow: 0 -1px 0 rgba(0,0,0,0.35), 0 1px 0 rgba(255,255,255,0.12);
}
.va-wax[data-cold="true"] .va-wax-num { color: ${C.paperLight}; }
.va-drip {
  position: absolute; top: 78%; inset-inline-start: 34%; width: calc(var(--s) * 0.1); height: calc(var(--s) * 0.12 + var(--melt) * 1px);
  background: ${C.ox}; border-radius: 0 0 999px 999px; transition: height 900ms var(--va-ease); z-index: -1;
}
.va-drip::after { content: ""; position: absolute; bottom: -4px; left: 50%; width: 140%; aspect-ratio: 1; transform: translateX(-50%); border-radius: 50%; background: inherit; }
.va-drip.b { inset-inline-start: 58%; width: calc(var(--s) * 0.07); height: calc(var(--s) * 0.08 + var(--melt) * 0.55px); }
.va-drop {
  position: absolute; top: calc(78% + var(--s) * 0.12 + var(--melt) * 1px); inset-inline-start: calc(34% + var(--s) * 0.015);
  width: calc(var(--s) * 0.07); aspect-ratio: 0.8; border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
  background: ${C.ox}; opacity: 0; animation: va-drop 900ms cubic-bezier(0.55, 0, 0.9, 0.4) both;
}
@keyframes va-drop { 0% { opacity: 1; transform: translateY(0) scale(1, 1.2); } 80% { opacity: 1; } 100% { opacity: 0; transform: translateY(46px) scale(0.8, 1); } }
.va-wax[data-stamp="true"] { animation: va-stamp 560ms cubic-bezier(0.2, 0.9, 0.3, 1) 200ms both; }
@keyframes va-stamp {
  0% { opacity: 0; transform: scale(1.8) rotate(-24deg); }
  55% { opacity: 1; transform: scale(0.92) rotate(-8deg); }
  100% { opacity: 1; transform: scale(1) rotate(-10deg); }
}
.va-ring { position: absolute; inset: 6%; border-radius: 50%; border: 2px solid ${C.ox}; opacity: 0; animation: va-ring 700ms var(--va-ease) 520ms both; }
@keyframes va-ring { from { opacity: 0.6; transform: scale(0.9); } to { opacity: 0; transform: scale(1.6); } }
.va-sealpos { position: absolute; inset-inline-end: -14px; bottom: -22px; z-index: 2; }

.va-scorerow { margin-top: 26px; display: flex; align-items: center; gap: 16px; }
.va-scorerow .va-need { font-size: 22px; font-weight: 600; line-height: 1.15; }
[dir="rtl"] .va-scorerow .va-need { line-height: 1.6; }
.va-scorerow .va-need b { color: ${C.ox}; font-weight: 700; }

/* judge */
.va-judge { display: flex; align-items: flex-start; gap: 10px; margin-top: 22px; }
.va-judge-face { flex: none; }
.va-judge-face .eyes { transform-box: fill-box; transform-origin: center; animation: va-blink 5.5s infinite; }
.va-judge-face[data-mood="thinking"] .pupils { animation: va-look 1.6s ease-in-out infinite; }
@keyframes va-blink { 0%, 94%, 100% { transform: scaleY(1); } 97% { transform: scaleY(0.1); } }
@keyframes va-look { 0%, 100% { transform: translateX(-2px); } 50% { transform: translateX(2px); } }
.va-scroll {
  position: relative; flex: 1; min-width: 0; padding: 10px 16px; background: ${C.paperLight};
  border-block: 1px solid rgba(28,22,19,0.22); font-size: 15px; line-height: 1.45;
}
[dir="rtl"] .va-scroll { font-size: 16px; line-height: 1.75; }
.va-scroll::before, .va-scroll::after {
  content: ""; position: absolute; top: -4px; bottom: -4px; width: 8px; border-radius: 4px;
  background: ${C.paperDeep}; border: 1px solid rgba(28,22,19,0.28);
}
.va-scroll::before { inset-inline-start: -4px; }
.va-scroll::after { inset-inline-end: -4px; }
.va-scroll .va-say { font-family: var(--va-display); font-size: 19px; font-style: italic; line-height: 1.3; }
[dir="rtl"] .va-scroll .va-say { font-family: var(--va-body); font-style: normal; font-size: 17px; line-height: 1.75; }
.va-steps { display: grid; gap: 4px; }
.va-steps li { display: flex; align-items: center; gap: 8px; color: ${C.inkSoft}; transition: color 200ms ease; }
.va-steps li[data-on="true"] { color: ${C.ink}; }
.va-steps .dot { width: 8px; height: 8px; border-radius: 50%; border: 1px solid ${C.inkSoft}; flex: none; transition: background-color 200ms ease; }
.va-steps li[data-on="true"] .dot { background: ${C.ox}; border-color: ${C.ox}; }

/* verdict headings */
.va-verdict { margin-top: 30px; font-size: 52px; font-weight: 700; line-height: 0.95; color: ${C.ox}; }
[dir="rtl"] .va-verdict { line-height: 1.3; font-size: 46px; }
.va-verdict.ink { color: ${C.ink}; }
.va-vs { display: flex; align-items: flex-end; gap: 14px; margin-top: 10px; }
.va-vs .big { font-size: 64px; font-weight: 600; line-height: 0.8; }
.va-vs .need { font-size: 64px; font-weight: 600; line-height: 0.8; color: ${C.ox}; }
.va-phone .va-verdict, .va-phone .va-reveal { text-align: center; }
.va-phone .va-vs { justify-content: center; }
.va-phone .va-verdict + .va-placard, .va-phone div + .va-placard { margin-top: 10px; }
.va-reveal { animation: va-in 380ms var(--va-ease) 700ms both; }
@keyframes va-in { from { opacity: 0; transform: translateY(6px); } }

.va-objection {
  position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none;
}
.va-objection span {
  font-family: var(--va-display); font-size: clamp(18px, 6.5cqi, 30px); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; white-space: nowrap;
  border: 3px solid ${C.ox}; color: ${C.ox}; padding: 4px 16px; background: rgba(241, 232, 214, 0.9);
  animation: va-objection 380ms cubic-bezier(0.2, 0.9, 0.3, 1) 120ms both;
}
[dir="rtl"] .va-objection span { letter-spacing: 0; text-transform: none; }
@keyframes va-objection { 0% { opacity: 0; transform: scale(1.5) rotate(-14deg); } 100% { opacity: 1; transform: scale(1) rotate(-8deg); } }

/* brass shutter */
.va-shutterbar {
  position: fixed; inset-inline: 0; bottom: 0; z-index: 20; display: grid; justify-items: center; gap: 6px;
  padding: 10px 20px calc(env(safe-area-inset-bottom) + 10px);
  background: linear-gradient(to top, ${C.paper} 75%, rgba(241,232,214,0));
}
.va-shutter {
  position: relative; width: 68px; height: 68px; border-radius: 50%; border: 0; padding: 0; cursor: pointer;
  background: radial-gradient(circle at 35% 30%, #e9cf8f 0%, #b58b3a 45%, #7d5a1c 100%);
  box-shadow: 0 8px 18px -8px rgba(60,35,5,0.7), inset 0 -3px 6px rgba(60,35,5,0.45), inset 0 2px 3px rgba(255,240,200,0.6);
  transition: transform 160ms var(--va-ease);
}
.va-shutter::before { content: ""; position: absolute; inset: 9px; border-radius: 50%; background: ${C.ink}; box-shadow: inset 0 2px 6px rgba(0,0,0,0.6); }
.va-shutter svg { position: absolute; inset: 9px; width: calc(100% - 18px); height: calc(100% - 18px); transition: transform 400ms var(--va-ease); }
.va-shutter:active { transform: scale(0.95); }
.va-shutter:active svg { transform: rotate(40deg); }
.va-shutter[aria-disabled="true"] { cursor: progress; }
.va-shutter[aria-disabled="true"] svg { animation: va-spin 2.4s linear infinite; }
@keyframes va-spin { to { transform: rotate(360deg); } }
.va-shutterlabel { font-size: 15px; font-weight: 600; }
.va-linkbtn { min-height: 44px; padding-inline: 12px; background: none; border: 0; font: inherit; font-size: 14px; color: ${C.inkSoft}; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

/* ledger (phone feed) */
.va-ledger { margin-top: 40px; border-top: 1px solid ${C.ink}; padding-top: 12px; }
.va-ledger h2, .va-drawer h3 { font-family: var(--va-display); font-size: 22px; font-weight: 600; }
.va-entry { display: flex; align-items: flex-start; gap: 10px; width: 100%; padding: 10px 0; border-bottom: 1px solid rgba(28,22,19,0.14); }
.va-entry .lbl { font-weight: 600; font-size: 15px; }
.va-entry .joke { font-size: 13px; color: ${C.inkSoft}; line-height: 1.4; }
.va-entry .sc { margin-inline-start: auto; font-size: 24px; font-weight: 600; line-height: 1; }
.va-entry[data-crowned="true"] .sc { color: ${C.ox}; }

/* buttons */
.va-btn {
  display: inline-flex; min-height: 52px; align-items: center; justify-content: center; gap: 10px;
  padding-inline: 24px; border-radius: 2px; border: 0; cursor: pointer; font: inherit; font-size: 17px; font-weight: 600;
  background: ${C.ox}; color: ${C.paper}; transition: transform 160ms var(--va-ease), background-color 160ms ease;
}
.va-btn:active { transform: scale(0.97); }
@media (hover: hover) and (pointer: fine) { .va-btn:hover { background: ${C.oxDeep}; } }
.va-langs { display: inline-flex; gap: 2px; }
.va-langs button { min-width: 44px; min-height: 44px; padding-inline: 8px; border: 0; background: none; font: inherit; font-size: 14px; color: ${C.inkSoft}; cursor: pointer; border-radius: 2px; }
.va-langs button[aria-pressed="true"] { color: ${C.ink}; font-weight: 600; text-decoration: underline; text-decoration-color: ${C.ox}; text-decoration-thickness: 2px; text-underline-offset: 6px; }

/* rules list */
.va-rules { display: grid; gap: 14px; }
.va-rules li { display: flex; gap: 12px; align-items: flex-start; font-size: 15px; line-height: 1.45; }
[dir="rtl"] .va-rules li { line-height: 1.8; }
.va-rules svg { flex: none; color: ${C.ox}; margin-top: 2px; }

/* intro */
.va-intro h1 { font-size: 40px; font-weight: 700; line-height: 1; }
[dir="rtl"] .va-intro h1 { line-height: 1.4; font-size: 38px; }
.va-intro .name { font-size: 34px; font-weight: 600; line-height: 1.05; }
[dir="rtl"] .va-intro .name { line-height: 1.5; }
.va-enter { animation: va-in 420ms var(--va-ease) both; }

/* buzzer */
.va-buzzer {
  position: fixed; inset: 0; z-index: 40; display: grid; place-content: center; justify-items: center; gap: 14px;
  padding: 24px; text-align: center; background: rgba(241,232,214,0.97);
  animation: va-fade 240ms ease-out both;
}
@keyframes va-fade { from { opacity: 0; } }
.va-buzzer h1 { font-size: clamp(64px, 14vw, 160px); font-weight: 700; color: ${C.ox}; line-height: 0.9; animation: va-slam 420ms cubic-bezier(0.2, 0.9, 0.3, 1) both; }
[dir="rtl"] .va-buzzer h1 { line-height: 1.3; }
@keyframes va-slam { 0% { opacity: 0; transform: scale(1.4); } 100% { opacity: 1; transform: scale(1); } }
.va-buzzer .won { font-size: clamp(24px, 4vw, 44px); font-weight: 600; line-height: 1.15; }
[dir="rtl"] .va-buzzer .won { line-height: 1.6; }
.va-unfurl { transform-origin: top center; animation: va-unfurl 700ms var(--va-ease) 250ms both; }
@keyframes va-unfurl { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }

/* ---------- desktop wall ---------- */
.va-desk {
  height: 100dvh; min-height: 760px; grid-template-rows: auto auto minmax(0, 1fr) auto; grid-template-columns: minmax(0, 1fr); padding: 20px 40px 16px; gap: 8px; overflow: hidden;
}
.va-deskhead { display: flex; align-items: center; justify-content: space-between; gap: 24px; border-bottom: 1px solid ${C.ink}; padding-bottom: 10px; }
.va-deskhead .va-logo { font-family: var(--va-display); font-size: 26px; font-weight: 600; }
.va-deskhead .cta { display: flex; align-items: center; gap: 14px; font-size: 15px; color: ${C.inkSoft}; }
.va-lawwall { justify-self: center; text-align: center; min-width: 560px; padding: 12px 72px 14px; background: ${C.ox}; color: ${C.paper};
  clip-path: polygon(0 0, 100% 0, calc(100% - 28px) 50%, 100% 100%, 0 100%, 28px 50%); }
.va-lawwall[data-final="true"] { background: ${C.ink}; }
.va-lawwall .ar { font-family: ${ruqaa.style.fontFamily}, serif; font-size: 54px; font-weight: 700; line-height: 1.3; }
.va-lawwall .fr { font-family: ${cormorant.style.fontFamily}, serif; font-style: italic; font-size: 26px; font-weight: 600; line-height: 1.1; opacity: 0.92; }
.va-wall { display: grid; grid-template-columns: 180px minmax(240px, 1fr) minmax(280px, 360px) minmax(300px, 1.25fr) 180px; align-items: center; gap: 28px; min-height: 0; }
.va-wall .center { height: 100%; min-height: 0; display: flex; flex-direction: column; justify-content: center; }
.va-wall .va-portrait { max-width: min(340px, calc((100dvh - 480px) * 0.72)); }
.va-banner { align-self: start; position: relative; display: grid; justify-items: center; }
.va-banner .rod { width: 100%; height: 8px; border-radius: 4px; background: linear-gradient(${C.goldInk}, #5a3f0a); }
.va-banner .cloth { position: relative; width: 84%; padding: 22px 12px 64px; display: grid; justify-items: center; gap: 10px; color: ${C.paper};
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 44px), 0 100%); }
.va-banner[data-holds="true"] .cloth { transform-origin: top center; animation: va-sway 6s ease-in-out infinite; }
@keyframes va-sway { 0%, 100% { transform: rotate(-0.8deg); } 50% { transform: rotate(0.8deg); } }
.va-banner .name { font-family: var(--va-display); font-size: 24px; font-weight: 600; text-align: center; line-height: 1.1; }
[dir="rtl"] .va-banner .name { line-height: 1.5; }
.va-banner .count { background: none; border: 0; padding: 0; color: inherit; cursor: help; font-size: 96px; font-weight: 600; line-height: 0.85; }
.va-banner .small { font-size: 14px; opacity: 0.9; text-align: center; }
.va-banner .tag { margin-top: 10px; font-size: 14px; font-weight: 600; color: ${C.ink}; display: inline-flex; align-items: center; gap: 6px; }
.va-side { display: grid; justify-items: center; gap: 18px; align-content: center; }
.va-side .need { font-size: 26px; font-weight: 600; text-align: center; line-height: 1.2; }
[dir="rtl"] .va-side .need { line-height: 1.6; }
.va-side .need b { color: ${C.ox}; }
.va-clockface .hand { transition: transform 1s linear; transform-box: view-box; transform-origin: 120px 120px; }
.va-labels { min-width: 0; overflow: hidden; border-top: 1px solid ${C.ink}; padding-top: 10px; }
.va-labels h2 { font-family: var(--va-display); font-size: 20px; font-weight: 600; margin-bottom: 2px; }
.va-label {
  width: 260px; padding: 12px 14px; gap: 4px; border-radius: 2px; background: ${C.paperLight};
  box-shadow: 0 6px 12px -8px rgba(40,22,12,0.45);
}
.va-label .t { font-family: var(--va-display); font-size: 20px; font-weight: 600; line-height: 1.1; }
[dir="rtl"] .va-label .t { line-height: 1.5; font-size: 19px; }
.va-label .m { font-size: 13px; color: ${C.inkSoft}; }
.va-label .j { font-size: 13px; line-height: 1.4; color: ${C.ink}; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.va-label .s { font-size: 30px; font-weight: 600; line-height: 1; }
.va-label[data-crowned="true"] .s { color: ${C.ox}; }

/* drawer */
.va-drawer { padding: 0 20px calc(env(safe-area-inset-bottom) + 24px); display: grid; gap: 24px; overflow-y: auto; }
.va-drawer h3 { margin-bottom: 8px; }
.va-portal [data-slot="drawer-title"] { font-family: var(--va-display); font-size: 26px; }

@media (prefers-reduced-motion: reduce) {
  .va-root *, .va-root *::before, .va-root *::after { animation: none !important; transition: none !important; }
  .va-drop { display: none; }
}
`;

/* ---------------- drawings ---------------- */

function Crown({ size = 28, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size * 0.75}
      viewBox="0 0 40 30"
      aria-hidden="true"
    >
      <path d="M4 24 L2 7 L12 15 L20 3 L28 15 L38 7 L36 24 Z" fill={color} />
      <rect x="4" y="25.5" width="32" height="3" rx="1" fill={color} />
    </svg>
  );
}

function Lozenge({ size = 24, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 1 L22 12 L12 23 L2 12 Z" fill={color} />
      <path
        d="M12 6 L17 12 L12 18 L7 12 Z"
        fill="none"
        stroke="rgba(0,0,0,0.28)"
        strokeWidth="1.4"
      />
    </svg>
  );
}

function Crest({ house, size = 24 }: { house: House; size?: number }) {
  return house === "gold" ? (
    <Crown size={size} />
  ) : (
    <Lozenge size={size * 0.9} />
  );
}

function scallop(cx: number, r1: number, r2: number, n: number) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n;
    const r = i % 2 === 0 ? r1 : r2;
    pts.push(
      `${(cx + r * Math.cos(a)).toFixed(2)},${(cx + r * Math.sin(a)).toFixed(2)}`,
    );
  }
  return pts.join(" ");
}
const SEAL_PTS = scallop(60, 58, 54, 26);

function SealDisc({ cold = false }: { cold?: boolean }) {
  const base = cold ? "#6e6058" : C.ox;
  const inner = cold ? "#5a4d46" : "#5a0f1d";
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <polygon points={SEAL_PTS} fill={base} />
      <circle
        cx="60"
        cy="60"
        r="44"
        fill="none"
        stroke={cold ? "#857770" : "#8d2235"}
        strokeWidth="2"
      />
      <circle cx="60" cy="60" r="39" fill={inner} />
      <ellipse
        cx="42"
        cy="34"
        rx="16"
        ry="6"
        fill="#fff"
        opacity="0.08"
        transform="rotate(-30 42 34)"
      />
    </svg>
  );
}

/** The Royal Judge: a wax seal with a face and a small crown. */
type Mood = "idle" | "thinking" | "pleased" | "stern" | "asleep";
function JudgeFace({ mood, size = 64 }: { mood: Mood; size?: number }) {
  const eye = "#f4dccb";
  return (
    <svg
      className="va-judge-face"
      data-mood={mood}
      width={size}
      height={size * 1.18}
      viewBox="0 0 120 142"
      aria-hidden="true"
    >
      <g transform="translate(40 0)">
        <path d="M4 24 L2 7 L12 15 L20 3 L28 15 L38 7 L36 24 Z" fill={C.gold} />
        <rect x="4" y="25.5" width="32" height="3" rx="1" fill={C.gold} />
      </g>
      <g transform="translate(0 22)">
        <polygon points={SEAL_PTS} fill={C.ox} />
        <circle cx="60" cy="60" r="44" fill="#5a0f1d" />
        {mood === "asleep" ? (
          <g stroke={eye} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M34 54 q8 6 16 0" />
            <path d="M70 54 q8 6 16 0" />
          </g>
        ) : mood === "pleased" ? (
          <g stroke={eye} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M34 56 q8 -8 16 0" />
            <path d="M70 56 q8 -8 16 0" />
          </g>
        ) : (
          <g className="eyes">
            <circle cx="42" cy="54" r="8" fill={eye} />
            <circle cx="78" cy="54" r="8" fill={eye} />
            <g className="pupils" fill={C.ink}>
              <circle cx="43" cy="55" r="3.6" />
              <circle cx="79" cy="55" r="3.6" />
            </g>
          </g>
        )}
        <g stroke={eye} strokeWidth="4" strokeLinecap="round" fill="none">
          {mood === "stern" ? (
            <>
              <path d="M30 38 L52 44" />
              <path d="M90 38 L68 44" />
            </>
          ) : mood === "thinking" ? (
            <>
              <path d="M32 40 L52 38" />
              <path d="M68 36 L88 32" />
            </>
          ) : (
            <>
              <path d="M32 40 q10 -6 20 -2" />
              <path d="M68 38 q10 -4 20 2" />
            </>
          )}
          {mood === "pleased" ? (
            <path d="M44 78 q16 14 32 0" />
          ) : mood === "stern" ? (
            <path d="M46 84 q14 -9 28 0" />
          ) : mood === "asleep" ? (
            <circle cx="60" cy="80" r="4" />
          ) : (
            <path d="M48 80 L72 80" />
          )}
        </g>
        {mood === "asleep" ? (
          <text
            x="96"
            y="20"
            fill={C.inkSoft}
            fontSize="18"
            fontFamily="serif"
            fontStyle="italic"
          >
            z
          </text>
        ) : null}
      </g>
    </svg>
  );
}

function Cord() {
  return (
    <svg className="va-cord" viewBox="0 0 300 44" aria-hidden="true">
      <path
        d="M40 44 L150 8 L260 44"
        stroke="currentColor"
        strokeWidth="1.2"
        fill="none"
      />
      <circle cx="150" cy="7" r="4.5" fill={C.ink} />
      <circle cx="150" cy="7" r="1.6" fill={C.paperDeep} />
    </svg>
  );
}

function Aperture() {
  return (
    <svg viewBox="0 0 58 58" aria-hidden="true">
      <g stroke="#8c6a2a" strokeWidth="1.5" fill="none">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path
            key={a}
            d="M29 29 L29 6 A23 23 0 0 1 48.9 17.5 Z"
            transform={`rotate(${a} 29 29)`}
          />
        ))}
      </g>
      <circle cx="29" cy="29" r="6" fill="#0b0907" />
    </svg>
  );
}

/* rule icons, one stroke family */
function RuleIcon({ i }: { i: number }) {
  const p = {
    width: 26,
    height: 26,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  if (i === 0)
    return (
      <svg {...p} aria-hidden="true">
        <path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z" />
        <circle cx="12" cy="13.2" r="3.4" />
      </svg>
    );
  if (i === 1)
    return (
      <svg {...p} aria-hidden="true">
        <path d="M12 3c3 4.2 5.5 7.4 5.5 10.5a5.5 5.5 0 0 1-11 0C6.5 10.4 9 7.2 12 3z" />
        <path d="M10 15.5a2 2 0 0 0 2 2" />
      </svg>
    );
  return (
    <svg {...p} aria-hidden="true">
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 2.5M10 2h4" />
    </svg>
  );
}

/* ---------------- small pieces ---------------- */

type View =
  | "intro"
  | "loading"
  | "empty"
  | "throne"
  | "judging"
  | "crowned"
  | "short"
  | "rejected"
  | "recess"
  | "slow";

const clock = (s: number | null) =>
  s === null ? "–:––" : `0:${String(Math.max(0, s)).padStart(2, "0")}`;

function WaxScore({
  value,
  size,
  melted = 0,
  melting = false,
  stamp = false,
  cold = false,
  ticker = false,
  from = 0,
}: {
  value: number;
  size: number;
  melted?: number;
  melting?: boolean;
  stamp?: boolean;
  cold?: boolean;
  ticker?: boolean;
  from?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <div
      className="va-wax"
      data-stamp={stamp}
      data-cold={cold}
      style={
        {
          "--s": `${size}px`,
          "--melt": Math.min(melted, 40) * (size / 120),
        } as React.CSSProperties
      }
    >
      {melting ? (
        <>
          <span className="va-drip" />
          <span className="va-drip b" />
          <span key={value} className="va-drop" />
        </>
      ) : null}
      <SealDisc cold={cold} />
      {stamp ? <span className="va-ring" aria-hidden="true" /> : null}
      <span className="va-wax-num va-num">
        {ticker && !reduce ? (
          <NumberTicker value={value} startValue={from} delay={0.5} />
        ) : (
          value
        )}
      </span>
    </div>
  );
}

function Portrait({
  children,
  dim,
  beam,
  seal,
  label,
}: {
  children: ReactNode;
  dim?: boolean;
  beam?: boolean;
  seal?: ReactNode;
  label: string;
}) {
  return (
    <figure className="va-portrait" aria-label={label}>
      <Cord />
      <div className="va-frame">
        <div className="va-mat">
          <div className="va-canvas" data-dim={dim}>
            {children}
          </div>
        </div>
        {beam ? (
          <BorderBeam
            size={90}
            duration={4}
            borderWidth={2}
            colorFrom={C.gold}
            colorTo={C.ox}
          />
        ) : null}
        {seal ? <div className="va-sealpos">{seal}</div> : null}
      </div>
    </figure>
  );
}

function Photo({ src, alt }: { src: string; alt: string }) {
  // biome-ignore lint/performance/noImgElement: object URLs and remote champion photos, not optimisable
  return <img src={src} alt={alt} />;
}

function Engraved({ text, crown = true }: { text: string; crown?: boolean }) {
  return (
    <div className="va-engraved">
      {crown ? <Crown size={44} color="rgba(75,63,55,0.55)" /> : null}
      <p className="va-display va-it">{text}</p>
    </div>
  );
}

function Judge({
  mood,
  size = 64,
  children,
}: {
  mood: Mood;
  size?: number;
  children: ReactNode;
}) {
  return (
    <div className="va-judge">
      <JudgeFace mood={mood} size={size} />
      <div className="va-scroll" aria-live="polite">
        {children}
      </div>
    </div>
  );
}

function Deliberation({ d }: { d: Dict }) {
  const [step, setStep] = useState(1);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, 3)), 1400);
    return () => clearInterval(id);
  }, []);
  return (
    <ol className="va-steps">
      {d.steps.map((s, i) => (
        <li key={s} data-on={i < step}>
          <span className="dot" aria-hidden="true" />
          {s}
        </li>
      ))}
    </ol>
  );
}

function Shutter({
  onClick,
  label,
  busy,
  size,
}: {
  onClick: () => void;
  label: string;
  busy?: boolean;
  size?: number;
}) {
  return (
    <button
      type="button"
      className="va-shutter"
      aria-label={label}
      aria-disabled={busy}
      onClick={busy ? undefined : onClick}
      style={size ? { width: size, height: size } : undefined}
    >
      <Aperture />
    </button>
  );
}

function Langs({
  locale,
  setLocale,
}: {
  locale: Locale;
  setLocale: (l: Locale) => void;
}) {
  const opts: [Locale, string, string][] = [
    ["en", "EN", "English"],
    ["fr", "FR", "Français"],
    ["ar", "ع", "العربية"],
  ];
  return (
    <div className="va-langs">
      {opts.map(([l, short, full]) => (
        <button
          key={l}
          type="button"
          aria-pressed={locale === l}
          aria-label={full}
          lang={l}
          onClick={() => setLocale(l)}
        >
          {short}
        </button>
      ))}
    </div>
  );
}

function Rules({ d }: { d: Dict }) {
  return (
    <ol className="va-rules">
      {d.rules.map((r, i) => (
        <li key={r}>
          <RuleIcon i={i} />
          <span>{r}</span>
        </li>
      ))}
    </ol>
  );
}

function HouseName({ house, d }: { house: House; d: Dict }) {
  return (
    <span
      style={{
        color: HOUSE_INK[house],
        fontWeight: 600,
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
      }}
    >
      <span className="va-swatch" style={{ background: HOUSE[house] }} />
      {d.house[house]}
    </span>
  );
}

const initials = (n: string | null) =>
  (n ?? "?")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

/* ---------------- derived state ---------------- */

function useView(p: VariantProps): View {
  if (p.intro) return "intro";
  if (!p.throne) return "loading";
  if (p.phase === "judging") return "judging";
  if (p.phase === "result" && p.verdict) {
    const v = p.verdict;
    if (v.kind === "verdict") return v.crowned ? "crowned" : "short";
    return v.kind;
  }
  return p.throne.champion_name ? "throne" : "empty";
}

function judgeLine(view: View, p: VariantProps, d: Dict, need: number) {
  const v = p.verdict;
  const joke =
    v && (v.kind === "verdict" || v.kind === "rejected") ? v.joke : "";
  const say = (s: string) => (
    <p className="va-say" dir="auto">
      {s}
    </p>
  );
  switch (view) {
    case "loading":
      return { mood: "idle" as Mood, body: say(d.assembling) };
    case "empty":
      return { mood: "idle" as Mood, body: say(d.emptyLine) };
    case "judging":
      return { mood: "thinking" as Mood, body: <Deliberation d={d} /> };
    case "crowned":
      return { mood: "pleased" as Mood, body: say(joke) };
    case "short":
    case "rejected":
      return { mood: "stern" as Mood, body: say(joke) };
    case "recess":
      return { mood: "asleep" as Mood, body: say(p.t.recess) };
    case "slow":
      return { mood: "stern" as Mood, body: say(p.t.slow) };
    default:
      return {
        mood: "idle" as Mood,
        body: say(
          p.throne?.champion_joke
            ? `${p.throne.champion_joke} ${d.idle(p.throne.champion_label, need)}`
            : d.idle(p.throne?.champion_label ?? "", need),
        ),
      };
  }
}

/* ---------------- portrait content (shared) ---------------- */

function PortraitFor({
  view,
  p,
  d,
  sealSize,
}: {
  view: View;
  p: VariantProps;
  d: Dict;
  sealSize: number;
}) {
  const th = p.throne;
  const v = p.verdict?.kind === "verdict" ? p.verdict : null;
  const melted = th ? Math.max(0, th.champion_score - p.effective) : 0;
  const showPreview =
    (view === "judging" ||
      view === "crowned" ||
      view === "short" ||
      view === "rejected") &&
    p.preview;
  const champ = th?.champion_image_url;

  let seal: ReactNode = null;
  if (view === "throne" || view === "recess" || view === "slow")
    seal = (
      <WaxScore value={p.effective} size={sealSize} melted={melted} melting />
    );
  if (view === "crowned" && v)
    seal = (
      <WaxScore
        value={v.score}
        size={sealSize}
        stamp
        ticker
        from={v.championScore}
      />
    );
  if (view === "short" && v)
    seal = <WaxScore value={v.score} size={sealSize} cold />;

  return (
    <Portrait
      label={showPreview ? d.exhibit : (th?.champion_label ?? p.t.empty)}
      dim={view === "short"}
      beam={view === "judging"}
      seal={seal}
    >
      {showPreview && p.preview ? (
        <Photo src={p.preview} alt={d.exhibit} />
      ) : view === "loading" ? (
        <div className="va-engraved">
          <JudgeFace mood="idle" size={72} />
        </div>
      ) : view === "empty" ? (
        <Engraved text={p.t.empty} />
      ) : champ ? (
        <Photo src={champ} alt={th?.champion_label ?? ""} />
      ) : (
        <Engraved text={th?.champion_label ?? ""} />
      )}
      {view === "rejected" ? (
        <div className="va-objection">
          <span>{d.inadmissible}</span>
        </div>
      ) : null}
    </Portrait>
  );
}

function Placard({ view, p, d }: { view: View; p: VariantProps; d: Dict }) {
  const th = p.throne;
  const v = p.verdict?.kind === "verdict" ? p.verdict : null;
  if (view === "loading")
    return (
      <div className="va-placard" aria-hidden="true">
        <div
          style={{
            height: 26,
            width: 160,
            margin: "6px auto 0",
            background: C.paperDeep,
          }}
        />
      </div>
    );
  if (view === "empty")
    return (
      <div className="va-placard">
        <h2 className="va-display va-it">{p.t.empty}</h2>
        <p className="va-byline">{d.anyObject}</p>
      </div>
    );
  if (view === "judging")
    return (
      <div className="va-placard">
        <h2 className="va-display va-it">{p.t.judging}</h2>
      </div>
    );
  if ((view === "crowned" || view === "short") && v)
    return (
      <div className="va-placard">
        <h2 className="va-display va-it">{v.label}</h2>
        <p className="va-byline">
          {v.name} · <HouseName house={v.house} d={d} />
        </p>
      </div>
    );
  if (view === "rejected")
    return (
      <div className="va-placard">
        <h2 className="va-display va-it">{d.exhibit}</h2>
      </div>
    );
  return (
    <div className="va-placard">
      <h2 className="va-display va-it">{th?.champion_label}</h2>
      <p className="va-byline">
        {th?.champion_name}
        {th?.champion_house ? (
          <>
            {" · "}
            <HouseName house={th.champion_house} d={d} />
          </>
        ) : null}
        {th && th.defences > 0 ? (
          <>
            {" · "}
            {th.defences} {p.t.defences}
          </>
        ) : null}
      </p>
    </div>
  );
}

function VerdictBlock({
  view,
  p,
  d,
}: {
  view: View;
  p: VariantProps;
  d: Dict;
}) {
  const v = p.verdict?.kind === "verdict" ? p.verdict : null;
  if (view === "crowned" && v)
    return (
      <div>
        <h1 className="va-display va-verdict">{p.t.crowned}</h1>
        <div className="va-reveal">
          <p style={{ marginTop: 8, fontSize: 17, fontWeight: 600 }}>
            {d.holds(d.house[v.house])}
          </p>
          {p.throne?.champion_name ? (
            <p className="va-soft" style={{ fontSize: 14, marginTop: 2 }}>
              {d.dethroned(p.throne.champion_name, v.championScore)}
            </p>
          ) : null}
        </div>
      </div>
    );
  if (view === "short" && v)
    return (
      <div>
        <h1 className="va-display va-verdict ink">{p.t.notEnough}</h1>
        <div className="va-vs">
          <span className="big va-num">{v.score}</span>
          <span
            className="va-soft va-num"
            style={{ fontSize: 40, lineHeight: 0.8 }}
          >
            /
          </span>
          <span className="need va-num">{v.championScore + 3}</span>
          <span className="va-soft" style={{ fontSize: 14, paddingBottom: 2 }}>
            {d.against}
          </span>
        </div>
      </div>
    );
  if (view === "rejected")
    return (
      <h1 className="va-display va-verdict" style={{ marginTop: 24 }}>
        {p.t.rejected}
      </h1>
    );
  return null;
}

/* ---------------- buzzer ---------------- */

function Buzzer({ p, d }: { p: VariantProps; d: Dict }) {
  const th = p.throne;
  const winner: House | null = th?.champion_name
    ? th.champion_house
    : (p.rounds[0]?.winner_house ?? null);
  const n = th?.round_no ?? p.rounds[0]?.round_no ?? 0;
  useEffect(() => {
    if (winner) crownBurst([HOUSE[winner], C.ox, C.paper]);
  }, [winner]);
  return (
    <div className="va-buzzer" role="alert">
      <h1 className="va-display">{d.time}</h1>
      {winner ? (
        <>
          <div className="va-unfurl" style={{ width: 150 }}>
            <BannerCloth house={winner} d={d} compact />
          </div>
          <p className="va-display won">{d.roundWon(d.house[winner], n)}</p>
        </>
      ) : (
        <p className="va-display won">{d.noWinner}</p>
      )}
      <p className="va-soft" style={{ fontSize: 15 }}>
        {d.nextLaw}
      </p>
    </div>
  );
}

function BannerCloth({
  house,
  d,
  wins,
  compact,
}: {
  house: House;
  d: Dict;
  wins?: number;
  compact?: boolean;
}) {
  return (
    <div style={{ display: "grid", justifyItems: "center" }}>
      <div
        className="rod"
        style={{
          width: "100%",
          height: 8,
          borderRadius: 4,
          background: C.goldInk,
        }}
      />
      <div
        className="cloth"
        style={{
          background: HOUSE[house],
          width: "84%",
          padding: compact ? "16px 10px 52px" : undefined,
          display: "grid",
          justifyItems: "center",
          gap: 8,
          color: C.paper,
          clipPath:
            "polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 36px), 0 100%)",
        }}
      >
        <Crest house={house} size={compact ? 30 : 36} />
        <span
          className="va-display"
          style={{
            fontSize: 20,
            fontWeight: 600,
            textAlign: "center",
            lineHeight: 1.3,
          }}
        >
          {d.house[house]}
        </span>
        {wins !== undefined ? <span className="va-num">{wins}</span> : null}
      </div>
    </div>
  );
}

/* ---------------- phone ---------------- */

function PhoneMenu({ p, d }: { p: VariantProps; d: Dict }) {
  return (
    <Drawer>
      <DrawerTrigger className="va-iconbtn" aria-label={d.menu}>
        <Menu size={22} strokeWidth={1.6} />
      </DrawerTrigger>
      <DrawerContent className="va-portal" dir={p.rtl ? "rtl" : "ltr"}>
        <DrawerHeader>
          <DrawerTitle>{d.menu}</DrawerTitle>
          <DrawerDescription>
            {p.me ? (
              <span style={{ fontSize: 15 }}>
                {d.youAre} <b style={{ color: C.ink }}>{p.me.name}</b>{" "}
                {d.of(d.house[p.me.house])}
              </span>
            ) : (
              d.drawing
            )}
          </DrawerDescription>
        </DrawerHeader>
        <div className="va-drawer">
          <section>
            <h3>{d.language}</h3>
            <Langs locale={p.locale} setLocale={p.setLocale} />
          </section>
          <section>
            <h3>{d.howItWorks}</h3>
            <Rules d={d} />
          </section>
          <section>
            <h3>{d.pastRounds}</h3>
            {p.rounds.length === 0 ? (
              <p className="va-soft" style={{ fontSize: 14 }}>
                {d.noRounds}
              </p>
            ) : (
              <ul style={{ display: "grid", gap: 8 }}>
                {p.rounds.map((r) => (
                  <li
                    key={r.id}
                    style={{
                      display: "flex",
                      gap: 8,
                      fontSize: 14,
                      alignItems: "baseline",
                    }}
                  >
                    <span className="va-soft">{d.round(r.round_no)}</span>
                    <span style={{ fontWeight: 600 }}>
                      {cap(lawName(r.law, p.locale))}
                    </span>
                    <span style={{ marginInlineStart: "auto" }}>
                      {r.winner_house ? (
                        <HouseName house={r.winner_house} d={d} />
                      ) : (
                        "–"
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function ClockRow({ p, d }: { p: VariantProps; d: Dict }) {
  const th = p.throne;
  const s = p.secondsLeft;
  const final = th ? th.round_no % 3 === 0 : false;
  return (
    <>
      <div className="va-clockrow" data-low={s !== null && s <= 10}>
        <span>
          {th ? d.round(th.round_no) : " "}
          {final ? <span className="va-finaltag"> · {d.final}</span> : null}
        </span>
        <span className="va-time va-num">{clock(s)}</span>
        <span className="va-tally">
          {(["gold", "indigo"] as const).map((h) => (
            <span key={h} title={`${d.house[h]} ${th?.[`${h}_wins`] ?? 0}`}>
              <span className="va-swatch" style={{ background: HOUSE[h] }} />
              <b className="va-num" style={{ fontSize: 17 }}>
                {th?.[`${h}_wins`] ?? 0}
              </b>
            </span>
          ))}
        </span>
      </div>
      <Progress
        value={s === null ? 0 : (s / 45) * 100}
        aria-label={d.timeLeft}
      />
    </>
  );
}

function Ledger({ feed, d }: { feed: Challenge[]; d: Dict }) {
  const items = [...feed].slice(0, 6).reverse();
  return (
    <section className="va-ledger">
      <h2>{d.recent}</h2>
      {items.length === 0 ? (
        <p className="va-soft" style={{ fontSize: 14, marginTop: 6 }}>
          {d.noVerdicts}
        </p>
      ) : (
        <AnimatedList delay={350} className="gap-0">
          {items.map((c) => (
            <div key={c.id} className="va-entry" data-crowned={c.crowned}>
              <Avatar>
                <AvatarFallback
                  style={{
                    background: c.house ? HOUSE[c.house] : C.paperDeep,
                    color: C.paper,
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {initials(c.name)}
                </AvatarFallback>
              </Avatar>
              <div style={{ minWidth: 0 }}>
                <p className="lbl">
                  {c.crowned ? (
                    <span style={{ color: C.ox, marginInlineEnd: 4 }}>
                      <Crown size={14} />
                    </span>
                  ) : null}
                  {c.label}
                </p>
                <p className="joke">
                  {c.name}
                  {c.joke ? ` · ${c.joke}` : ""}
                </p>
              </div>
              <span className="sc va-num">{c.score}</span>
            </div>
          ))}
        </AnimatedList>
      )}
    </section>
  );
}

function Phone({ view, p, d }: { view: View; p: VariantProps; d: Dict }) {
  const th = p.throne;
  const final = th ? th.round_no % 3 === 0 : false;
  const need = p.effective + 3;
  const j = judgeLine(view, p, d, need);
  const result = view === "crowned" || view === "short" || view === "rejected";
  return (
    <div className="va-phone">
      <main className="va-main">
        <header className="va-mast">
          <Logo locale={p.locale} className="va-logo" />
          <PhoneMenu p={p} d={d} />
        </header>
        <ClockRow p={p} d={d} />
        {view === "loading" ? (
          <div className="va-ribbon va-ribbon-skel" aria-hidden="true" />
        ) : (
          <div className="va-ribbon" data-final={final}>
            <h1 className="va-display">{d.lawLine(p.law)}</h1>
          </div>
        )}
        <div
          style={{
            maxWidth: result ? 200 : 256,
            marginInline: "auto",
            marginTop: 4,
          }}
        >
          <PortraitFor view={view} p={p} d={d} sealSize={92} />
        </div>
        {result ? <VerdictBlock view={view} p={p} d={d} /> : null}
        {view === "rejected" ? null : <Placard view={view} p={p} d={d} />}
        {view === "throne" || view === "slow" || view === "recess" ? (
          <p
            className="va-display va-need"
            style={{
              textAlign: "center",
              fontSize: 21,
              fontWeight: 600,
              marginTop: 8,
            }}
          >
            {d.beat(need)}
            <span
              className="va-soft"
              style={{
                display: "block",
                fontFamily: "var(--va-body)",
                fontSize: 13,
                fontWeight: 400,
              }}
            >
              {d.melting}
            </span>
          </p>
        ) : null}
        <Judge mood={j.mood} size={56}>
          {j.body}
        </Judge>
        <Ledger feed={p.feed} d={d} />
      </main>
      <div className="va-shutterbar">
        <Shutter
          onClick={p.snap}
          label={d.camera}
          busy={view === "judging" || view === "loading"}
        />
        <span className="va-shutterlabel">
          {result ? d.another : p.t.beatIt}
        </span>
        {result ? (
          <button type="button" className="va-linkbtn" onClick={p.reset}>
            {d.back}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- desktop ---------------- */

function CourtClock({ p, d }: { p: VariantProps; d: Dict }) {
  const s = p.secondsLeft;
  const frac = s === null ? 0 : Math.max(0, Math.min(1, s / 45));
  const low = s !== null && s <= 10;
  const R = 100;
  const circ = 2 * Math.PI * R;
  const ticks = Array.from({ length: 45 }, (_, i) => i);
  const th = p.throne;
  return (
    <div style={{ display: "grid", justifyItems: "center", gap: 8 }}>
      <svg
        className="va-clockface"
        width="240"
        height="240"
        viewBox="0 0 240 240"
        role="img"
      >
        <title>{s === null ? "" : `${s} ${d.timeLeft}`}</title>
        <circle
          cx="120"
          cy="120"
          r="116"
          fill={C.paperLight}
          stroke={C.ink}
          strokeWidth="1.5"
        />
        <circle
          cx="120"
          cy="120"
          r="110"
          fill="none"
          stroke="rgba(28,22,19,0.2)"
        />
        {ticks.map((i) => (
          <line
            key={i}
            x1="120"
            y1={i % 5 === 0 ? 12 : 15}
            x2="120"
            y2="22"
            stroke={C.ink}
            strokeWidth={i % 5 === 0 ? 2 : 1}
            transform={`rotate(${i * 8} 120 120)`}
          />
        ))}
        <circle
          cx="120"
          cy="120"
          r={R}
          fill="none"
          stroke={low ? C.ox : C.gold}
          strokeOpacity={0.35}
          strokeWidth="10"
          strokeDasharray={`${circ * frac} ${circ}`}
          transform="rotate(-90 120 120)"
          style={{ transition: "stroke-dasharray 1s linear" }}
        />
        <g className="hand" style={{ transform: `rotate(${frac * 360}deg)` }}>
          <line
            x1="120"
            y1="120"
            x2="120"
            y2="30"
            stroke={low ? C.ox : C.ink}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
        <circle
          cx="120"
          cy="120"
          r="52"
          fill={C.paperLight}
          stroke="rgba(28,22,19,0.2)"
        />
        <text
          x="120"
          y="134"
          textAnchor="middle"
          fontFamily={cormorant.style.fontFamily}
          fontSize="40"
          fontWeight="600"
          fill={low ? C.ox : C.ink}
          style={{ fontVariantNumeric: "tabular-nums lining-nums" }}
        >
          {clock(s)}
        </text>
      </svg>
      <p style={{ fontSize: 15 }}>
        {th ? d.round(th.round_no) : ""}
        {th && th.round_no % 3 === 0 ? (
          <span className="va-finaltag"> · {d.final}</span>
        ) : null}
      </p>
    </div>
  );
}

function WallBanner({
  house,
  p,
  d,
}: {
  house: House;
  p: VariantProps;
  d: Dict;
}) {
  const th = p.throne;
  const wins = th?.[`${house}_wins`] ?? 0;
  const holds = th?.champion_name ? th.champion_house === house : false;
  return (
    <div className="va-banner" data-holds={holds}>
      <div className="rod" />
      <div className="cloth" style={{ background: HOUSE[house] }}>
        <Crest house={house} size={40} />
        <span className="name">{d.house[house]}</span>
        <Tooltip>
          <TooltipTrigger
            render={<button type="button" />}
            className="count va-num"
          >
            {wins}
          </TooltipTrigger>
          <TooltipContent>{d.roundsWonBy(d.house[house])}</TooltipContent>
        </Tooltip>
        <span className="small">{d.roundsWon}</span>
      </div>
      {holds ? (
        <span className="tag">
          <Crown size={16} color={C.ox} />
          {d.onThrone}
        </span>
      ) : null}
      {p.me?.house === house ? (
        <span className="tag va-soft" style={{ fontWeight: 400 }}>
          {d.you}
        </span>
      ) : null}
    </div>
  );
}

function MuseumLabel({ c, d, rtl }: { c: Challenge; d: Dict; rtl: boolean }) {
  return (
    <Card
      className="va-label ring-0"
      data-crowned={c.crowned}
      dir={rtl ? "rtl" : "ltr"}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
        <p className="t va-it" style={{ flex: 1, minWidth: 0 }}>
          {c.label}
        </p>
        <span className="s va-num">{c.score}</span>
      </div>
      <p className="m">
        {d.by} {c.name}
        {c.house ? (
          <>
            {" · "}
            <HouseName house={c.house} d={d} />
          </>
        ) : null}
      </p>
      {c.joke ? <p className="j">{c.joke}</p> : null}
    </Card>
  );
}

function Desk({ view, p, d }: { view: View; p: VariantProps; d: Dict }) {
  const th = p.throne;
  const final = th ? th.round_no % 3 === 0 : false;
  const need = p.effective + 3;
  const j = judgeLine(view, p, d, need);
  const result = view === "crowned" || view === "short" || view === "rejected";
  const lawKey = th?.law ?? "";
  return (
    <div className="va-desk">
      <header className="va-deskhead">
        <Logo locale={p.locale} className="va-logo" />
        <div className="cta">
          <span>{d.phoneCta}</span>
          <Shutter
            onClick={p.snap}
            label={d.camera}
            size={52}
            busy={view === "judging" || view === "loading"}
          />
        </div>
      </header>
      {th ? (
        <div className="va-lawwall" data-final={final}>
          <p className="ar" lang="ar" dir="rtl">
            {lawName(lawKey, "ar")} يفوز
          </p>
          <p className="fr" lang="fr">
            {cap(lawName(lawKey, "fr"))} gagne
          </p>
        </div>
      ) : (
        <div
          className="va-lawwall"
          style={{ height: 120, background: C.paperDeep }}
        />
      )}
      <section className="va-wall">
        <WallBanner house="gold" p={p} d={d} />
        <CourtClock p={p} d={d} />
        <div className="center">
          <PortraitFor view={view} p={p} d={d} sealSize={110} />
          {view === "rejected" ? null : <Placard view={view} p={p} d={d} />}
        </div>
        <div className="va-side">
          {result ? (
            <VerdictBlock view={view} p={p} d={d} />
          ) : view === "throne" || view === "recess" || view === "slow" ? (
            <p className="va-display need">
              {d.beat(need)}
              <span
                className="va-soft"
                style={{
                  display: "block",
                  fontFamily: "var(--va-body)",
                  fontSize: 14,
                  fontWeight: 400,
                }}
              >
                {d.melting}
              </span>
            </p>
          ) : view === "empty" ? (
            <p className="va-display need">{d.anyObject}</p>
          ) : null}
          <div style={{ width: "100%" }}>
            <Judge mood={j.mood} size={72}>
              {j.body}
            </Judge>
          </div>
          {result ? (
            <button type="button" className="va-btn" onClick={p.reset}>
              {d.back}
            </button>
          ) : null}
        </div>
        <WallBanner house="indigo" p={p} d={d} />
      </section>
      <section className="va-labels">
        <h2>{d.recent}</h2>
        {p.feed.length === 0 ? (
          <p className="va-soft" style={{ fontSize: 15, padding: "12px 0" }}>
            {d.noVerdicts}
          </p>
        ) : (
          <div dir="ltr">
            <Marquee
              pauseOnHover
              className="[--duration:70s] [--gap:20px] px-0"
            >
              {p.feed.map((c) => (
                <MuseumLabel key={c.id} c={c} d={d} rtl={p.rtl} />
              ))}
            </Marquee>
          </div>
        )}
      </section>
    </div>
  );
}

/* ---------------- intro ---------------- */

function Intro({ p, d }: { p: VariantProps; d: Dict }) {
  const me = p.me;
  const reveal = me ? (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <div style={{ width: 96, flex: "none" }} className="va-unfurl">
        <BannerCloth house={me.house} d={d} compact />
      </div>
      <div>
        <p className="va-soft" style={{ fontSize: 15 }}>
          {d.youAre}
        </p>
        <p className="va-display name">{me.name}</p>
        <p style={{ fontSize: 16, marginTop: 2 }}>{d.of(d.house[me.house])}</p>
      </div>
    </div>
  ) : (
    <p className="va-soft">{d.drawing}</p>
  );
  const cta = (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
      }}
    >
      <button type="button" className="va-btn" onClick={p.dismissIntro}>
        {d.enter}
      </button>
      <Langs locale={p.locale} setLocale={p.setLocale} />
    </div>
  );
  return (
    <main
      className="va-intro va-enter"
      style={{
        maxWidth: 1080,
        marginInline: "auto",
        padding:
          "max(env(safe-area-inset-top), 16px) 20px calc(env(safe-area-inset-bottom) + 24px)",
      }}
    >
      <header className="va-mast" style={{ marginBottom: 28 }}>
        <Logo locale={p.locale} className="va-logo" />
      </header>
      <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-20 lg:pt-10">
        <section>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <JudgeFace mood="idle" size={64} />
            <h1 className="va-display">{d.introTitle}</h1>
          </div>
          <div style={{ marginTop: 24 }}>
            <Rules d={d} />
          </div>
        </section>
        <section
          style={{
            borderTop: `1px solid ${C.ink}`,
            paddingTop: 20,
            display: "grid",
            gap: 24,
          }}
        >
          {reveal}
          {cta}
        </section>
      </div>
    </main>
  );
}

/* ---------------- root ---------------- */

export function VariantA(props: VariantProps) {
  const d = D[props.locale];
  const view = useView(props);
  const crowned =
    view === "crowned" && props.verdict?.kind === "verdict"
      ? props.verdict.label
      : null;

  useEffect(() => {
    if (crowned) {
      const id = setTimeout(
        () => crownBurst([C.ox, C.gold, "#e9cf8f", C.paper]),
        520,
      );
      return () => clearTimeout(id);
    }
  }, [crowned]);

  useEffect(() => {
    if (view === "slow") toast(d.slowToast, { id: "va-slow" });
  }, [view, d.slowToast]);

  return (
    <DirectionProvider direction={props.rtl ? "rtl" : "ltr"}>
      <TooltipProvider>
        <style>{CSS}</style>
        <div
          className="va-root"
          dir={props.rtl ? "rtl" : "ltr"}
          lang={props.locale}
        >
          {view === "intro" ? (
            <Intro p={props} d={d} />
          ) : (
            <>
              <Phone view={view} p={props} d={d} />
              <Desk view={view} p={props} d={d} />
              {props.buzzer ? <Buzzer p={props} d={d} /> : null}
            </>
          )}
          <Toaster
            theme="light"
            position="top-center"
            dir={props.rtl ? "rtl" : "ltr"}
          />
        </div>
      </TooltipProvider>
    </DirectionProvider>
  );
}
