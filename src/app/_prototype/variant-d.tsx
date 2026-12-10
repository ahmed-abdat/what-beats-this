"use client";
// FINAL game screen "Court (final)": C's photo-first craft, the Judge as an animated LogoMark.
// Idle: the champion photo is the hero, the Judge is a small badge. Verdicts: the Judge takes the stage.

import {
  Check,
  ChevronRight,
  Crown,
  Droplet,
  Images,
  Menu,
  Share2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Cairo, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import Link from "next/link";
import {
  type CSSProperties,
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { HallOfFame } from "@/components/hall-of-fame";
import { LiveTicker } from "@/components/live-ticker";
import { LocaleMenu } from "@/components/locale-menu";
import { RoomCodeForm } from "@/components/room-code-form";
import { RoomQr } from "@/components/room-qr";
import { AnimatedList } from "@/components/ui/animated-list";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { crownBurst } from "@/components/ui/confetti";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { NumberTicker } from "@/components/ui/number-ticker";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  JESTER_NAME,
  JESTER_PLAYER_ID,
  jesterLine,
  type Locale,
  lawName,
} from "@/lib/i18n";
import {
  buzz,
  type Reaction,
  sfx,
  speak,
  stopSpeaking,
  useRoom,
} from "@/lib/room";
import { roomPath } from "@/lib/room-code";
import {
  type Challenge,
  type CourtBest,
  type House,
  type MyCourt,
  type Player,
  supabase,
  type Throne,
} from "@/lib/supabase";
import type { RoomIssue, VariantProps } from "./contract";

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--vd-mono",
});
const grotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--vd-sans",
});
const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--vd-ar",
});
const FONTS = `${mono.variable} ${grotesk.variable} ${cairo.variable}`;

const GOLD = "#E8B94A";
const INDIGO = "#5B5BD6";
const OXBLOOD = "#6B1424";
const ROUND_S = 45;
const VOTE_URL =
  "https://supabase.com/builderday/city/nouakchott/p/what-beats-this";
const houseColor = (h: House | null | undefined) =>
  h === "indigo" ? INDIGO : GOLD;

/* ---------- copy ---------- */
const COPY = {
  en: {
    round: "Round",
    final: "Wild card",
    beat: "Beat",
    melting: "melts 1 pt/s",
    jester: "Court Jester",
    house: { gold: "Gold", indigo: "Indigo" },
    houseOf: (h: string) => `House ${h}`,
    newChampion: "New champion",
    yours: "The throne is yours",
    needed: "needed",
    shortBy: (n: number) => `Short by ${n}`,
    objHint: "Objects only. No people, screens or text.",
    slowHint: "One photo every 8 seconds",
    snap: "Snap an object",
    gallery: "Gallery",
    galleryAria: "Choose a photo from your gallery",
    sending: "Sending to the Judge…",
    back: "Back to the throne",
    winsRound: (h: string, n: number) => `House ${h} wins round ${n}`,
    noWinner: "Nobody held the throne",
    next: "New law, empty throne",
    introTitle: "The throne is open",
    rules: [
      "Each round has a law: snap a real object that fits it",
      "The Judge scores it out of 100. The champion's score melts every second.",
      "Beat it by 3 to take the throne. At the buzzer, the throne's house wins.",
    ],
    yourName: "Your royal name",
    clerk: "The clerk is writing your name",
    enter: "Enter the court",
    loading: "The court is assembling",
    record: "Court record",
    lastRounds: "Past rounds",
    join: "Join on your phone",
    joinHint: "Scan, snap an object, take the throne",
    noCases: "No cases yet. The first photo opens the session.",
    secs: "s",
    menu: "Court menu",
    language: "Language",
    rulesTitle: "How the court works",
    roundWins: "rounds won",
    holds: "Holds the throne",
    jesterHolds: "The Jester holds the throne",
    hail: "Long live",
    boo: "Boo",
    taunt: (l: string, s: number) => `Your ${l} is melting… ${s} s`,
    sound: "Sound on",
    soundOff: "Sound off",
    share: "Share",
    linkCopied: "Link copied",
    shareCrown: (l: string, n: number) =>
      `I took the throne with ${l} (${n}). What beats this?`,
    vote: "Enjoyed the court? Vote for What Beats This on Builder Day",
    myCourt: "My court",
    thisGame: "This game",
    crowns: "Crowns",
    onThrone: "On the throne",
    roundsWon: "Rounds won",
    entries: "Entries",
    rankOf: (r: number, n: number) => `#${r} of ${n}`,
    unranked: "Unranked",
    bestObject: "Best object",
    allTime: "All time",
    houseScore: "House score",
    yourHouse: "Your house",
    hm: (h: number, m: number) => `${h}h ${m}m`,
    noEntries: "No entries yet",
    courtError: "The clerk couldn't find your file.",
    retry: "Try again",
    onThisPhone: "Your record lives on this phone. No account needed.",
  },
  fr: {
    round: "Manche",
    final: "Joker",
    beat: "Dépasse",
    melting: "fond de 1 pt/s",
    jester: "Bouffon de la cour",
    house: { gold: "Or", indigo: "Indigo" },
    houseOf: (h: string) => `Maison ${h}`,
    newChampion: "Nouveau champion",
    yours: "Le trône est à toi",
    needed: "requis",
    shortBy: (n: number) => `Il manque ${n}`,
    objHint: "Des objets seulement, ni personnes, ni écrans, ni texte",
    slowHint: "Une photo toutes les 8 secondes",
    snap: "Photographier un objet",
    gallery: "Galerie",
    galleryAria: "Choisir une photo dans ta galerie",
    sending: "Envoi au Juge…",
    back: "Retour au trône",
    winsRound: (h: string, n: number) => `La maison ${h} gagne la manche ${n}`,
    noWinner: "Personne n'a tenu le trône",
    next: "Nouvelle loi, trône vide",
    introTitle: "Le trône est à prendre",
    rules: [
      "Chaque manche a sa loi : photographie un vrai objet qui la respecte",
      "Le Juge note sur 100, et le score du champion fond à chaque seconde",
      "Bats-le de 3 points et le trône est à toi. Au buzzer, la maison du trône gagne",
    ],
    yourName: "Ton nom royal",
    clerk: "Le greffier écrit ton nom",
    enter: "Entrer dans la cour",
    loading: "La cour s'assemble",
    record: "Procès-verbal",
    lastRounds: "Manches passées",
    join: "Rejoins sur ton téléphone",
    joinHint: "Scanne, photographie un objet, prends le trône",
    noCases:
      "Aucune affaire pour l'instant : la première photo ouvre la séance",
    secs: "s",
    menu: "Menu de la cour",
    language: "Langue",
    rulesTitle: "Comment juge la cour",
    roundWins: "manches gagnées",
    holds: "Tient le trône",
    jesterHolds: "Le Bouffon tient le trône",
    hail: "Vive le champion",
    boo: "Huée",
    taunt: (l: string, s: number) => `Ton ${l} fond… ${s} s`,
    sound: "Son activé",
    soundOff: "Son coupé",
    share: "Partager",
    linkCopied: "Lien copié",
    shareCrown: (l: string, n: number) =>
      `J'ai pris le trône avec ${l} (${n}). Qui bat ça ?`,
    vote: "La cour t'a plu ? Vote pour What Beats This au Builder Day",
    myCourt: "Ma cour",
    thisGame: "Cette partie",
    crowns: "Couronnes",
    onThrone: "Sur le trône",
    roundsWon: "Manches gagnées",
    entries: "Photos jugées",
    rankOf: (r: number, n: number) => `${r}${r === 1 ? "er" : "e"} sur ${n}`,
    unranked: "Pas encore classé",
    bestObject: "Meilleur objet",
    allTime: "Depuis le début",
    houseScore: "Score des maisons",
    yourHouse: "Ta maison",
    hm: (h: number, m: number) => `${h} h ${String(m).padStart(2, "0")}`,
    noEntries: "Aucune photo pour l'instant",
    courtError: "Le greffier ne trouve pas ton dossier.",
    retry: "Réessayer",
    onThisPhone: "Ton dossier reste sur ce téléphone, sans compte.",
  },
  ar: {
    round: "الجولة",
    final: "جولة المفاجأة",
    beat: "تجاوز",
    melting: "يذوب نقطة كل ثانية",
    jester: "مهرّج البلاط",
    house: { gold: "الذهب", indigo: "النيل" },
    houseOf: (h: string) => `بيت ${h}`,
    newChampion: "بطل جديد",
    yours: "العرش لك",
    needed: "المطلوب",
    shortBy: (n: number) => `ينقصك ${n}`,
    objHint: "أغراض فقط، بلا أشخاص ولا شاشات ولا نصوص",
    slowHint: "صورة كل 8 ثوانٍ",
    snap: "صوّر غرضًا",
    gallery: "المعرض",
    galleryAria: "اختر صورة من معرض الصور",
    sending: "نرسل الصورة إلى القاضي…",
    back: "العودة إلى العرش",
    winsRound: (h: string, n: number) => `بيت ${h} يفوز بالجولة ${n}`,
    noWinner: "ما صمد أحد على العرش",
    next: "قانون جديد، والعرش شاغر",
    introTitle: "العرش لمن يأخذه",
    rules: [
      "لكل جولة قانون: صوِّر شيئًا حقيقيًا يوافقه",
      "يمنحه القاضي درجة من 100، ونقاط البطل تذوب مع كل ثانية",
      "تفوّق عليه بثلاث نقاط والعرش لك، وعند الصافرة يفوز بيتُ صاحب العرش",
    ],
    yourName: "اسمك الملكي",
    clerk: "الكاتب يكتب اسمك",
    enter: "ادخل المحكمة",
    loading: "المحكمة تجتمع",
    record: "محضر الجلسة",
    lastRounds: "الجولات السابقة",
    join: "انضم من هاتفك",
    joinHint: "امسح الرمز، صوّر غرضًا، وخذ العرش",
    noCases: "لا قضايا بعد، وأول صورة تفتح الجلسة",
    secs: "ث",
    menu: "قائمة المحكمة",
    language: "اللغة",
    rulesTitle: "كيف تحكم المحكمة",
    roundWins: "جولات فاز بها",
    holds: "صاحب العرش",
    jesterHolds: "المهرّج على العرش",
    hail: "عاش البطل",
    boo: "هووو",
    taunt: (l: string, s: number) => `«${l}» يذوب… ${s} ث`,
    sound: "الصوت مفعّل",
    soundOff: "الصوت مغلق",
    share: "مشاركة",
    linkCopied: "تم نسخ الرابط",
    shareCrown: (l: string, n: number) =>
      `أخذت العرش بـ «${l}» (${n}). من يتفوق على هذا؟`,
    vote: "أعجبتك المحكمة؟ صوّت لـ What Beats This في Builder Day",
    myCourt: "محكمتي",
    thisGame: "هذه اللعبة",
    crowns: "التيجان",
    onThrone: "على العرش",
    roundsWon: "جولات فزت بها",
    entries: "صور محكومة",
    rankOf: (r: number, n: number) => `المركز ${r} من ${n}`,
    unranked: "بلا ترتيب بعد",
    bestObject: "أفضل غرض",
    allTime: "منذ البداية",
    houseScore: "نتيجة البيوت",
    yourHouse: "بيتك",
    hm: (h: number, m: number) => `${h} س ${m} د`,
    noEntries: "لا صور بعد",
    courtError: "لم يجد الكاتب ملفّك.",
    retry: "حاول مجددًا",
    onThisPhone: "سجلّك محفوظ على هذا الهاتف، بلا حساب.",
  },
} as const;
type Copy = (typeof COPY)[Locale];
type T = VariantProps["t"];

/* ---------- hooks ---------- */
function useMedia(q: string) {
  const [m, setM] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
}

/* ---------- the Judge: the logo mark with a living iris ---------- */
type Mood = "idle" | "thinking" | "delighted" | "appalled" | "stern" | "asleep";
const CX = 24;
const CY = 30.5;
const R = 12.3;
const APERTURE: Record<Mood, number> = {
  idle: 6.5,
  thinking: 5.5,
  delighted: 10,
  appalled: 2.2,
  stern: 3.6,
  asleep: 0.6,
};
const OUTER =
  "M8.53 24.23 8.52 24.77 7.82 27.29 7.54 29.29 7.55 31.72 7.90 34.11 8.60 36.43 9.64 38.63 10.99 40.65 12.62 42.44 14.49 43.99 16.57 45.23 18.83 46.17 21.19 46.76 23.60 47 26.03 46.87 28.41 46.40 30.69 45.58 32.14 44.85 33.82 43.76 35.08 42.73 36.22 41.59 37.25 40.33 38.16 38.98 39.08 37.19 39.66 35.68 40.32 32.93 40.50 30.10 40.26 27.67 39.45 24.35 43.21 9.92 43.24 9.36 43.09 8.79 42.68 8.22 42.07 7.85 41.43 7.74 40.74 7.88 33.46 13.28 32.97 13.47 32.45 13.44 31.79 12.96 25.39 3.56 24.78 3.08 24.01 2.90 23.25 3.07 22.61 3.56 16.21 12.96 15.55 13.44 15.03 13.47 14.54 13.28 7.42 7.96 6.63 7.74 5.79 7.90 5.32 8.22 4.96 8.68 4.77 9.27 4.77 9.83Z" +
  "M37.50 30.17 37.30 32.81 36.60 35.36 35.41 37.72 33.78 39.81 31.77 41.54 29.47 42.84 26.96 43.67 24.33 44 21.69 43.80 19.14 43.10 16.78 41.91 14.69 40.28 12.96 38.27 11.66 35.97 10.83 33.46 10.50 30.83 10.70 28.19 11.40 25.64 12.59 23.28 14.22 21.19 16.23 19.46 18.53 18.16 21.04 17.33 23.67 17 26.31 17.20 28.86 17.90 31.22 19.09 33.31 20.72 35.04 22.73 36.34 25.03 37.17 27.54Z";
const BLADES = [0, 60, 120, 180, 240, 300];

function JudgeMark({
  mood,
  strike = false,
  size = 40,
  className = "",
}: {
  mood: Mood;
  strike?: boolean;
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={`vd-judge ${className}`}
      data-mood={mood}
      data-strike={strike}
      style={{ "--ap": `${APERTURE[mood]}px` } as CSSProperties}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={`${uid}c`}>
          <rect x="0" y="0" width="48" height="14.8" />
        </clipPath>
        <clipPath id={`${uid}b`}>
          <rect x="0" y="14.5" width="48" height="34" />
        </clipPath>
        <clipPath id={`${uid}i`}>
          <circle cx={CX} cy={CY} r={R} />
        </clipPath>
      </defs>
      <g className="vd-crownpart" clipPath={`url(#${uid}c)`}>
        <path fillRule="evenodd" d={OUTER} fill="currentColor" />
      </g>
      <g clipPath={`url(#${uid}b)`}>
        <path fillRule="evenodd" d={OUTER} fill="currentColor" />
      </g>
      <circle className="vd-glint" cx={CX + 2.2} cy={CY - 2.4} r={1.3} />
      <g clipPath={`url(#${uid}i)`}>
        <g className="vd-iris">
          {BLADES.map((a) => (
            <g key={`r${a}`} transform={`rotate(${a} ${CX} ${CY})`}>
              <g className="vd-blade">
                <rect
                  x={CX}
                  y={CY - 28}
                  width={16}
                  height={56}
                  className="vd-blade-fill"
                />
              </g>
            </g>
          ))}
          {BLADES.map((a) => (
            <g key={`l${a}`} transform={`rotate(${a} ${CX} ${CY})`}>
              <g className="vd-blade">
                <line
                  x1={CX}
                  y1={CY - 28}
                  x2={CX}
                  y2={CY}
                  className="vd-seam"
                />
              </g>
            </g>
          ))}
        </g>
      </g>
      <circle className="vd-shock" cx={CX} cy={CY} r={18} />
    </svg>
  );
}

/* ---------- small pieces ---------- */
function Ring({
  value,
  size,
  stroke,
  color = "#F6EFE0",
  track = "rgba(246,239,224,.16)",
}: {
  value: number;
  size: number;
  stroke: number;
  color?: string;
  track?: string;
}) {
  const r = (size - stroke) / 2;
  const v = Math.max(0, Math.min(1, value));
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="vd-ring"
      aria-hidden="true"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={track}
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray="100 100"
        strokeDashoffset={100 - v * 100}
        className="vd-ring-bar"
      />
    </svg>
  );
}

function Crest({ house }: { house: House }) {
  return (
    <svg
      className="vd-crest"
      viewBox="0 0 32 38"
      aria-hidden="true"
      style={{ "--h": houseColor(house) } as CSSProperties}
    >
      <path d="M2 2h28v17c0 9-6.5 14.5-14 17C8.5 33.5 2 28 2 19Z" />
    </svg>
  );
}

function NamePlate({
  me,
  c,
  onOpen,
}: {
  me: VariantProps["me"];
  c: Copy;
  /** Makes the plate the entry to "My court". */
  onOpen?: () => void;
}) {
  if (!me)
    return (
      <output className="vd-plate" aria-busy="true">
        <span className="sr-only">{c.clerk}</span>
        <span className="vd-skel vd-skel-name" aria-hidden="true" />
      </output>
    );
  const Tag = onOpen ? "button" : "div";
  return (
    <Tag
      {...(onOpen
        ? {
            type: "button" as const,
            onClick: onOpen,
            "aria-haspopup": "dialog" as const,
          }
        : {})}
      className="vd-plate"
      data-open={onOpen ? true : undefined}
      style={{ "--h": houseColor(me.house) } as CSSProperties}
    >
      <Crest house={me.house} />
      <span className="vd-plate-name">
        <bdi>{me.name}</bdi>
      </span>
      <span className="vd-plate-house">{c.houseOf(c.house[me.house])}</span>
      {onOpen ? (
        <span className="vd-plate-go">
          {c.myCourt}
          <ChevronRight className="vd-chev size-4" aria-hidden />
        </span>
      ) : null}
    </Tag>
  );
}

/** The AI rival has no house: a neutral tag that reads "Court Jester". */
function ChampTag({
  house,
  name,
  jester,
  c,
}: {
  house: House | null;
  name: string;
  jester: boolean;
  c: Copy;
}) {
  if (jester)
    return (
      <span className="vd-tag" data-jester="true">
        <i aria-hidden="true" />
        <bdi>{c.jester}</bdi>
      </span>
    );
  return house ? <HouseTag house={house} label={name} /> : null;
}

function HouseTag({ house, label }: { house: House; label: string }) {
  return (
    <span
      className="vd-tag"
      style={{ "--h": houseColor(house) } as CSSProperties}
    >
      <i aria-hidden="true" />
      <bdi>{label}</bdi>
    </span>
  );
}

function Rules({ c }: { c: Copy }) {
  return (
    <ol className="vd-rules">
      {c.rules.map((r, i) => (
        <li key={r}>
          <span className="vd-num">{i + 1}</span>
          {r}
        </li>
      ))}
    </ol>
  );
}

function quote(text: string, locale: Locale) {
  const [o, e] =
    locale === "ar" ? ["«", "»"] : locale === "fr" ? ["« ", " »"] : ["“", "”"];
  return (
    <>
      {o}
      <bdi dir="auto">{text}</bdi>
      {e}
    </>
  );
}

function Tomato({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="14" r="8" fill="#E2552F" />
      <path
        d="M12 6.5c-1.5-2-3.5-2.2-5-1.5 1.6.4 2.6 1.2 3 2.4-1.8-.2-3.2.4-4 1.6 2-.3 3.6 0 4.6.9L12 8.6l1.4 1.3c1-.9 2.6-1.2 4.6-.9-.8-1.2-2.2-1.8-4-1.6.4-1.2 1.4-2 3-2.4-1.5-.7-3.5-.5-5 1.5Z"
        fill="#3F7A3A"
      />
    </svg>
  );
}

function ReactBar({
  c,
  onReact,
}: {
  c: Copy;
  onReact: (t: Reaction["type"]) => void;
}) {
  const [pop, setPop] = useState<{ t: string; n: number } | null>(null);
  const tap = (t: Reaction["type"]) => {
    setPop((p) => ({ t, n: (p?.n ?? 0) + 1 }));
    buzz(15);
    onReact(t);
  };
  return (
    <div className="vd-react">
      <button
        type="button"
        onClick={() => tap("hail")}
        key={pop?.t === "hail" ? `h${pop.n}` : "h"}
        data-pop={pop?.t === "hail"}
      >
        <Crown className="size-5" style={{ color: GOLD }} aria-hidden />
        {c.hail}
      </button>
      <button
        type="button"
        onClick={() => tap("boo")}
        key={pop?.t === "boo" ? `b${pop.n}` : "b"}
        data-pop={pop?.t === "boo"}
      >
        <Tomato className="size-5" />
        {c.boo}
      </button>
    </div>
  );
}

/* ---------- photo ---------- */
function Sensor({ throne }: { throne: Throne | null }) {
  const empty = throne && !throne.champion_name;
  return (
    <div className="vd-sensor" aria-hidden="true">
      {throne?.champion_image_url && !empty ? (
        // biome-ignore lint/performance/noImgElement: storage URLs
        <img src={throne.champion_image_url} alt="" className="vd-img" />
      ) : (
        <div className="vd-void">
          <LogoMark className="vd-void-mark" />
        </div>
      )}
      <div className="vd-scrim" />
    </div>
  );
}

/* ---------- scene ---------- */
type Scene = {
  mood: Mood;
  strike: boolean;
  title: string | null;
  line: string;
  tone: "plain" | "win" | "objection";
};
function readScene(p: VariantProps, c: Copy, championLine: string): Scene {
  const v = p.phase === "result" ? p.verdict : null;
  const base: Scene = {
    mood: "idle",
    strike: false,
    title: null,
    line: "",
    tone: "plain",
  };
  if (!p.throne) return { ...base, mood: "thinking", line: `${c.loading}…` };
  if (p.phase === "judging")
    return {
      ...base,
      mood: "thinking",
      line: p.sending ? c.sending : p.t.judging,
    };
  if (v?.kind === "verdict" && v.crowned)
    return {
      ...base,
      mood: "delighted",
      strike: true,
      title: c.newChampion,
      line: v.joke,
      tone: "win",
    };
  if (v?.kind === "verdict")
    return { ...base, mood: "stern", title: p.t.notEnough, line: v.joke };
  if (v?.kind === "rejected")
    return {
      ...base,
      mood: "appalled",
      title: p.t.rejected,
      line: v.joke,
      tone: "objection",
    };
  if (v?.kind === "recess")
    return { ...base, mood: "stern", line: p.t.judgeMissed };
  if (v?.kind === "closed")
    return { ...base, mood: "asleep", line: p.t.closed };
  if (v?.kind === "slow") return { ...base, mood: "stern", line: p.t.slow };
  return {
    ...base,
    line: championLine,
  };
}

/* ---------- main ---------- */
export function VariantD(props: VariantProps) {
  const {
    locale,
    setLocale,
    t,
    rtl,
    throne,
    law,
    effective,
    secondsLeft,
    buzzer,
    me,
    phase,
    verdict,
    snap,
    reset,
    dismissIntro,
    saveName,
  } = props;
  const c = COPY[locale];
  const desktop = useMedia("(min-width: 1024px)");
  const courtStatus = props.roomExpired
    ? "ended"
    : (throne?.status ?? props.status);
  const active = courtStatus === "live";
  const voiceEnabled = !!throne && throne.voice_enabled !== false;
  const closed = verdict?.kind === "closed";
  const playerNotice = verdict?.kind === "banned" ? "banned" : props.roomIssue;
  const canReadRoom = props.roomId === 1 || me !== null;
  // The public court can still be shown when the projector has no player seat.
  const spectator =
    desktop &&
    props.roomId === 1 &&
    !props.previewRanking &&
    (playerNotice === "playerCap" || playerNotice === "banned");
  const notice =
    courtStatus === "ended"
      ? "ended"
      : ((spectator ? null : playerNotice) ?? (active ? null : courtStatus));
  const room = useRoom(props.roomId, !props.previewRanking && canReadRoom);
  const [menu, setMenu] = useState(false);
  const [court, setCourt] = useState(false);
  const [flash, setFlash] = useState(0);
  // Each press closes the shutter's iris once; 0 = never pressed, no animation.
  const [shot, setShot] = useState(0);
  const [sound, setSound] = useState(false);
  const jester = throne?.champion_player === JESTER_PLAYER_ID;
  const jesterEntry = jester
    ? jesterLine(throne.champion_joke, locale)
    : undefined;
  const championLabel = jesterEntry?.label ?? throne?.champion_label;
  const championJoke = jesterEntry?.joke ?? throne?.champion_joke;
  const loading = throne === null;
  const empty = !!throne && !throne.champion_name;
  const scene = readScene(
    props,
    c,
    empty ? t.emptyThroneHint : (championJoke ?? championLabel ?? ""),
  );

  const needed = effective + 3;
  const snapLabelId = useId();
  const finalRound = !!throne && throne.round_no % 3 === 0;
  const champHouse = jester ? null : (throne?.champion_house ?? null);
  const roundLength =
    throne?.round_clock_seconds ?? throne?.round_seconds ?? ROUND_S;
  const timeRatio = secondsLeft === null ? 0 : secondsLeft / roundLength;
  const urgent =
    active && secondsLeft !== null && secondsLeft > 0 && secondsLeft <= 10;
  const scoreRatio =
    throne && throne.champion_score > 0 ? effective / throne.champion_score : 0;
  const crowned =
    phase === "result" && verdict?.kind === "verdict" && verdict.crowned;
  const iAmChamp =
    !!me &&
    !!throne?.champion_name &&
    throne.champion_name === me.name &&
    !jester;

  // Phone: verdict sounds, crowned fanfare + burst.
  const seen = useRef<string | null>(null);
  useEffect(() => {
    if (!active || phase !== "result" || !verdict) return;
    const key = JSON.stringify(verdict);
    if (seen.current === key) return;
    seen.current = key;
    if (verdict.kind === "verdict" && verdict.crowned) {
      setFlash((f) => f + 1);
      crownBurst([houseColor(verdict.house), "#F6EFE0"]);
      if (!desktop) {
        sfx.fanfare();
        buzz([60, 40, 120]);
      }
    } else if (!desktop) sfx.gavel();
  }, [active, phase, verdict, desktop]);

  // Phones buzz at 10 and 5; the stage ticks the last 10 s.
  useEffect(() => {
    if (!active || secondsLeft === null || (props.intro && !desktop)) return;
    if (!desktop && (secondsLeft === 10 || secondsLeft === 5)) buzz(30);
    if (desktop && sound && secondsLeft > 0 && secondsLeft <= 10) sfx.tick();
  }, [active, secondsLeft, desktop, sound, props.intro]);

  // Stage: the Judge reads room verdicts aloud only while the host allows it.
  const voiced = useRef<typeof room.lastVerdict>(null);
  useEffect(() => {
    if (!desktop) return;
    const v = room.lastVerdict;
    if (!voiceEnabled || !active) {
      voiced.current = v;
      stopSpeaking();
    } else if (!sound) {
      stopSpeaking();
    } else if (v && voiced.current !== v && Date.now() - v.at < 6000) {
      voiced.current = v;
      speak(v.joke, locale);
    }
  }, [room.lastVerdict, active, desktop, sound, locale, voiceEnabled]);

  const [roomV, setRoomV] = useState<typeof room.lastVerdict>(null);
  useEffect(() => {
    const v = room.lastVerdict;
    if (!v || !desktop || !active || Date.now() - v.at >= 6000) {
      setRoomV(null);
      return;
    }
    setRoomV(v);
    if (sound) {
      if (v.kind === "rejected") sfx.objection();
      else if (v.crowned) sfx.fanfare();
      else sfx.gavel();
    }
    if (v.crowned) crownBurst([houseColor(v.house), "#F6EFE0"]);
    const id = setTimeout(() => setRoomV(null), 6000);
    return () => clearTimeout(id);
  }, [room.lastVerdict, active, desktop, sound]);

  const roomCrown =
    roomV?.crowned &&
    roomV.name &&
    roomV.house &&
    roomV.label &&
    roomV.score !== undefined
      ? {
          name: roomV.name,
          house: roomV.house,
          label: roomV.label,
          score: roomV.score,
          joke: roomV.joke,
        }
      : null;
  const ownCrown =
    !notice && crowned && verdict?.kind === "verdict" ? verdict : null;
  const stageCrown = desktop && !notice ? roomCrown : null;
  const stageHasVerdict = (phase !== "idle" && !crowned) || !!roomV;
  const onSnap = () => {
    sfx.shutter();
    setShot((n) => n + 1);
    snap();
  };
  const onReact = (type: Reaction["type"]) => room.react(type, me?.house);
  // An open modal (intro, crowned takeover) makes the game behind it inert.
  // The stage (desktop/projector) never shows the intro: it is the phone's name and rules card.
  const showIntro = (props.intro || props.joinFailed) && !notice && !desktop;
  const modalOpen = !!ownCrown || !!stageCrown || showIntro;

  return (
    <div
      dir={rtl ? "rtl" : "ltr"}
      lang={locale}
      className={`${FONTS} vd`}
      style={{ "--accent": houseColor(champHouse) } as CSSProperties}
    >
      <style>{CSS}</style>
      {flash > 0 ? (
        <div key={flash} className="vd-flash" aria-hidden="true" />
      ) : null}

      {/* ================= PHONE ================= */}
      <div className="lg:hidden" inert={modalOpen}>
        {!desktop && !props.previewRanking && throne && !notice ? (
          <LiveTicker
            roomId={props.roomId}
            myName={me?.name ?? null}
            locale={locale}
          />
        ) : null}
        <main className="vd-phone" data-status={notice ?? undefined}>
          {!notice ? <Sensor throne={throne} /> : null}
          <div className="vd-hud">
            <header className="vd-top">
              <Logo locale={locale} className="vd-logo" />
              <button
                type="button"
                className="vd-icon-btn"
                onClick={() => setMenu(true)}
                aria-label={c.menu}
              >
                <Menu className="size-5" aria-hidden />
              </button>
            </header>
            {notice ? (
              !desktop && <CourtStatus {...props} notice={notice} />
            ) : (
              <>
                <LawBanner
                  loading={loading}
                  law={law}
                  t={t}
                  c={c}
                  round={throne?.round_no ?? 0}
                  finalRound={finalRound}
                />
                <div className="flex-1" />
                {loading ? (
                  <div className="vd-skel-block">
                    <span className="vd-skel w-1/2" />
                    <span className="vd-skel w-2/3" />
                  </div>
                ) : (
                  <Champion
                    throne={throne}
                    label={championLabel}
                    jester={jester}
                    empty={empty}
                    effective={effective}
                    needed={needed}
                    ratio={scoreRatio}
                    c={c}
                    t={t}
                  />
                )}
              </>
            )}
          </div>
        </main>

        {!notice ? (
          <section className="vd-record" aria-label={c.record}>
            <JudgeBadge
              mood={phase === "idle" ? scene.mood : "idle"}
              line={
                iAmChamp && secondsLeft !== null && throne
                  ? c.taunt(throne.champion_label, secondsLeft)
                  : phase === "idle"
                    ? scene.line
                    : (championJoke ?? t.emptyThroneHint)
              }
            />
            <div className="vd-record-meta">
              {me ? (
                <button
                  type="button"
                  className="vd-tag vd-tag-btn"
                  style={{ "--h": houseColor(me.house) } as CSSProperties}
                  onClick={() => setCourt(true)}
                  aria-haspopup="dialog"
                >
                  <i aria-hidden="true" />
                  <bdi>{me.name}</bdi>
                  <span className="sr-only">{`, ${c.myCourt}`}</span>
                  <ChevronRight className="vd-chev size-4" aria-hidden />
                </button>
              ) : null}
              {throne ? (
                <span className="vd-tally vd-num">
                  <i style={{ background: GOLD }} />
                  {throne.gold_wins}
                  <span className="opacity-50">:</span>
                  {throne.indigo_wins}
                  <i style={{ background: INDIGO }} />
                </span>
              ) : null}
            </div>
            <h2 className="vd-h">{c.record}</h2>
            {!loading && props.feed.length > 0 ? (
              <ReactBar c={c} onReact={onReact} />
            ) : null}
            <Feed feed={props.feed} c={c} loading={loading} locale={locale} />
          </section>
        ) : null}

        {!notice ? (
          <footer className="vd-bottom">
            <div className="vd-shutter-wrap">
              <div className="vd-shutter-row">
                <button
                  type="button"
                  className="vd-gallery"
                  onClick={props.pick}
                  disabled={
                    loading || closed || phase === "judging" || !props.canSnap
                  }
                  aria-label={c.galleryAria}
                >
                  <span className="vd-gallery-icon">
                    <Images className="size-5" aria-hidden />
                  </span>
                  <span className="vd-gallery-label" aria-hidden="true">
                    {c.gallery}
                  </span>
                </button>
                <button
                  type="button"
                  className="vd-shutter"
                  onClick={onSnap}
                  disabled={
                    loading || closed || phase === "judging" || !props.canSnap
                  }
                  aria-labelledby={snapLabelId}
                  data-urgent={urgent}
                >
                  <Ring
                    value={timeRatio}
                    size={92}
                    stroke={4}
                    color={urgent ? GOLD : "#F6EFE0"}
                  />
                  <span
                    key={shot}
                    className="vd-disc"
                    data-shot={shot > 0 || undefined}
                  />
                </button>
              </div>
              <span className="vd-snap-label" id={snapLabelId}>
                {law ? (
                  <>
                    {t.snapSomething} <bdi>{law}</bdi>
                    {!empty ? (
                      <span className="vd-snap-target">
                        {" · "}
                        {t.beatTarget} <bdi className="vd-num">{needed}</bdi>
                      </span>
                    ) : null}
                  </>
                ) : (
                  c.snap
                )}
              </span>
              <span className="vd-secs vd-num" data-urgent={urgent}>
                {secondsLeft === null ? "--" : secondsLeft}
                {c.secs}
              </span>
            </div>
          </footer>
        ) : null}

        <VerdictDrawer
          {...props}
          open={
            !desktop &&
            !notice &&
            (closed || phase === "judging" || (phase === "result" && !crowned))
          }
          scene={scene}
          c={c}
          onSnap={onSnap}
        />
      </div>

      {/* ================= STAGE ================= */}
      <div
        className="vd-stage hidden lg:grid"
        data-status={notice}
        inert={modalOpen}
      >
        <main className="vd-stage-photo">
          {desktop && !props.previewRanking && canReadRoom ? (
            <LiveTicker
              roomId={props.roomId}
              stage
              myName={null}
              locale={locale}
            />
          ) : null}
          {notice ? (
            desktop && <CourtStatus {...props} notice={notice} stage />
          ) : (
            <div className="vd-stage-hud">
              <div className="vd-band-top">
                <StageLaw
                  loading={loading}
                  lawCode={throne?.law}
                  locale={locale}
                  t={t}
                  c={c}
                  round={throne?.round_no ?? 0}
                  finalRound={finalRound}
                />
                <div className="vd-clock" data-urgent={urgent}>
                  <Ring
                    value={timeRatio}
                    size={136}
                    stroke={6}
                    color={urgent ? GOLD : "#F6EFE0"}
                  />
                  <span className="vd-num">
                    {secondsLeft === null ? "--" : secondsLeft}
                  </span>
                </div>
              </div>
              <div className="vd-band-mid">
                <div className="vd-frame">
                  <Sensor throne={throne} />
                </div>
                <div className="vd-band-side">
                  {phase !== "idle" && !crowned ? (
                    <StageVerdict {...props} scene={scene} c={c} />
                  ) : roomV ? (
                    <StageRoomVerdict v={roomV} c={c} t={t} locale={locale} />
                  ) : loading ? (
                    <div className="vd-skel-block">
                      <p className="vd-stage-label">{c.loading}</p>
                    </div>
                  ) : (
                    <>
                      {throne?.champion_name ? (
                        <ChampTag
                          house={champHouse}
                          name={throne.champion_name}
                          jester={jester}
                          c={c}
                        />
                      ) : null}
                      <p className="vd-stage-label">
                        {empty ? t.empty : <bdi>{championLabel}</bdi>}
                      </p>
                      <Score
                        empty={empty}
                        effective={effective}
                        needed={needed}
                        ratio={scoreRatio}
                        c={c}
                        emptyHint={t.emptyThroneHint}
                        big
                      />
                    </>
                  )}
                </div>
              </div>
              {!stageHasVerdict && !empty ? (
                <div className="vd-band-bot vd-stage-judge">
                  <JudgeMark
                    mood={loading ? "thinking" : scene.mood}
                    size={56}
                    className="vd-mark"
                  />
                  <p>{loading ? c.loading : quote(scene.line, locale)}</p>
                </div>
              ) : null}
            </div>
          )}
          <Floaters reactions={room.reactions} />
        </main>
        <Tower {...props} c={c} sound={sound} setSound={setSound} />
      </div>

      {ownCrown ? (
        <CrownedTakeover
          v={ownCrown}
          preview={props.preview}
          c={c}
          locale={locale}
          championScore={ownCrown.championScore}
          controls={desktop ? undefined : { onBack: reset, onReact }}
        />
      ) : stageCrown ? (
        <CrownedTakeover
          key={roomV?.at}
          v={stageCrown}
          preview={
            throne?.champion_name === stageCrown.name &&
            throne.champion_label === stageCrown.label &&
            throne.champion_score === stageCrown.score
              ? (throne.champion_image_url ?? null)
              : null
          }
          c={c}
          locale={locale}
        />
      ) : null}
      {buzzer && throne && !notice ? (
        <Buzzer throne={throne} house={champHouse} c={c} />
      ) : null}
      {showIntro ? (
        <Intro
          {...props}
          c={c}
          onEnter={() => {
            setSound(true);
            dismissIntro();
            sfx.gavel();
          }}
        />
      ) : null}
      <CourtMenu
        open={menu}
        onOpenChange={setMenu}
        c={c}
        t={t}
        me={props.roomIssue === "wrongRoom" ? null : me}
        roomId={props.roomId}
        saveName={saveName}
        locale={locale}
        setLocale={setLocale}
        rtl={rtl}
        law={law}
        rounds={props.rounds}
        previewRanking={props.previewRanking}
        onOpenCourt={() => {
          setMenu(false);
          setCourt(true);
        }}
      />
      {me && props.roomIssue !== "wrongRoom" ? (
        <CourtSheet
          open={court}
          onOpenChange={setCourt}
          c={c}
          t={t}
          me={me}
          roomId={props.roomId}
          saveName={saveName}
          locale={locale}
          rtl={rtl}
          law={law}
          ownVerdict={verdict?.kind === "verdict" ? verdict : null}
          preview={props.previewCourt}
          canSnap={props.canSnap && !closed && phase !== "judging"}
          onSnap={() => {
            setCourt(false);
            onSnap();
          }}
        />
      ) : null}
    </div>
  );
}

/* ---------- pieces ---------- */
function CourtStatus({
  notice,
  stage,
  t,
  locale,
  me,
  verdict,
  previewRanking,
  secondsLeft,
  roomId,
  roomCode,
  roomExpired,
  throne,
  joinFailed,
  retryJoin,
}: Pick<
  VariantProps,
  | "t"
  | "locale"
  | "me"
  | "verdict"
  | "previewRanking"
  | "secondsLeft"
  | "roomId"
  | "roomCode"
  | "roomExpired"
  | "throne"
  | "joinFailed"
  | "retryJoin"
> & {
  notice: "lobby" | "paused" | "ended" | "banned" | RoomIssue;
  stage?: boolean;
}) {
  const title =
    notice === "banned"
      ? t.barred
      : notice === "ended" && roomExpired
        ? t.roomExpired
        : t[notice];
  const hints: Partial<Record<typeof notice, string>> = {
    lobby: t.lobbyHint,
    paused: t.pausedHint,
    banned: t.banned,
    unknownCode: t.unknownCodeHint,
  };
  const hint = hints[notice];
  const showCodeForm =
    notice === "unknownCode" ||
    notice === "playerCap" ||
    notice === "wrongRoom";
  const lobby = notice === "lobby";
  const c = COPY[locale];
  return (
    <section className="vd-status" data-status={notice}>
      {stage && lobby ? (
        <StageJoin c={c} t={t} code={roomCode} title={throne?.title} lobby />
      ) : null}
      <div aria-live="polite">
        {!stage || !lobby ? (
          <JudgeMark
            mood={notice === "banned" ? "stern" : "asleep"}
            size={stage ? 96 : 64}
            className="vd-mark"
          />
        ) : null}
        {!stage && lobby && me ? (
          <div className="vd-lobby-player">
            <strong>{t.youAreIn}</strong>
            <bdi>{me.name}</bdi>
            <HouseTag house={me.house} label={c.houseOf(c.house[me.house])} />
          </div>
        ) : null}
        <h1>{title}</h1>
        {hint ? <p>{hint}</p> : null}
        {!stage && lobby && joinFailed ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert">{t.nameLoadError}</p>
            <Button type="button" variant="secondary" onClick={retryJoin}>
              {t.retryName}
            </Button>
          </div>
        ) : null}
      </div>
      {notice === "wrongRoom" &&
      verdict?.kind === "wrongRoom" &&
      verdict.href ? (
        <Button
          nativeButton={false}
          render={<Link href={verdict.href} prefetch={false} />}
          className="h-11 self-start bg-gold text-ink hover:bg-gold/85"
        >
          {t.goToRoom}
        </Button>
      ) : null}
      {notice === "playerCap" ? (
        <Button
          type="button"
          variant="secondary"
          className="h-11 self-start"
          onClick={retryJoin}
        >
          {t.retryName}
        </Button>
      ) : null}
      {showCodeForm ? <RoomCodeForm t={t} label={t.enterRoomCode} /> : null}
      {stage && notice === "paused" && secondsLeft !== null ? (
        <p className="vd-status-clock vd-num">
          {secondsLeft}
          {c.secs}
        </p>
      ) : null}
      {notice === "ended" && (roomId === 1 || me || previewRanking) ? (
        <HallOfFame
          roomId={roomId}
          locale={locale}
          limit={5}
          meName={stage ? null : me?.name}
          previewRows={previewRanking}
          emptyMessage={t.noRanking}
          className="vd-status-ranking"
        />
      ) : null}
    </section>
  );
}

function JudgeBadge({ mood, line }: { mood: Mood; line: string }) {
  return (
    <div className="vd-badge" aria-live="polite">
      <JudgeMark mood={mood} size={36} className="vd-mark" />
      <p>
        <bdi>{line}</bdi>
      </p>
    </div>
  );
}

function LawBanner({
  loading,
  law,
  t,
  c,
  round,
  finalRound,
}: {
  loading: boolean;
  law: string;
  t: T;
  c: Copy;
  round: number;
  finalRound: boolean;
}) {
  return (
    <div className="vd-law">
      {loading ? (
        <span className="vd-skel vd-skel-law" />
      ) : (
        <>
          <h1 className="vd-law-text">
            {law} <span className="vd-law-wins">{t.wins}</span>
          </h1>
          <RoundMeta c={c} round={round} finalRound={finalRound} />
        </>
      )}
    </div>
  );
}

function RoundMeta({
  c,
  round,
  finalRound,
}: {
  c: Copy;
  round: number;
  finalRound: boolean;
}) {
  return (
    <span className="vd-law-meta">
      <span>
        {c.round} <b className="vd-num">{round}</b>
      </span>
      {finalRound ? <span className="vd-wild">{c.final}</span> : null}
    </span>
  );
}

function StageLaw({
  loading,
  lawCode,
  locale,
  t,
  c,
  round,
  finalRound,
}: {
  loading: boolean;
  lawCode?: string;
  locale: Locale;
  t: T;
  c: Copy;
  round: number;
  finalRound: boolean;
}) {
  if (loading || !lawCode)
    return <span className="vd-skel vd-skel-law" style={{ width: 420 }} />;
  const second: Locale = locale === "ar" ? "fr" : "ar";
  const wins2 = second === "ar" ? "يفوز" : "gagne";
  return (
    <div className="vd-stage-law">
      <RoundMeta c={c} round={round} finalRound={finalRound} />
      <h1 className="vd-stage-law-big">
        {lawName(lawCode, locale)} <span className="vd-law-wins">{t.wins}</span>
      </h1>
      {locale === "en" ? null : (
        <p
          className="vd-stage-law-small"
          lang={second}
          dir={second === "ar" ? "rtl" : "ltr"}
        >
          {lawName(lawCode, second)} {wins2}
        </p>
      )}
    </div>
  );
}

function Score({
  empty,
  effective,
  needed,
  ratio,
  c,
  emptyHint,
  big = false,
}: {
  empty: boolean;
  effective: number;
  needed: number;
  ratio: number;
  c: Copy;
  emptyHint: string;
  big?: boolean;
}) {
  const size = big ? 184 : 104;
  return (
    <div className="vd-score" data-big={big}>
      <div className="vd-score-ring" style={{ width: size, height: size }}>
        <Ring value={empty ? 0 : ratio} size={size} stroke={big ? 8 : 4} />
        <span className="vd-score-n vd-num">{empty ? "–" : effective}</span>
        {!empty ? (
          <span className="vd-melt">
            <Droplet className="vd-drip" aria-hidden />
            {c.melting}
          </span>
        ) : null}
      </div>
      <div className="vd-beat">
        {empty ? (
          <span className="vd-beat-any">{emptyHint}</span>
        ) : (
          <>
            <span>{c.beat}</span>
            <b className="vd-num">{needed}</b>
          </>
        )}
      </div>
    </div>
  );
}

function Champion({
  throne,
  label,
  jester,
  empty,
  effective,
  needed,
  ratio,
  c,
  t,
}: {
  throne: Throne | null;
  label: string | undefined;
  jester: boolean;
  empty: boolean;
  effective: number;
  needed: number;
  ratio: number;
  c: Copy;
  t: T;
}) {
  return (
    <section className="vd-champ" aria-live="polite">
      {!empty && throne?.champion_name && (throne.champion_house || jester) ? (
        <div className="flex flex-wrap items-center gap-2">
          <ChampTag
            house={throne.champion_house}
            name={throne.champion_name}
            jester={jester}
            c={c}
          />
          <span className="vd-defences">
            <bdi className="vd-num">{throne.defences}</bdi> {t.defences}
          </span>
        </div>
      ) : null}
      <p className="vd-label">{empty ? t.empty : <bdi>{label}</bdi>}</p>
      <Score
        empty={empty}
        effective={effective}
        needed={needed}
        ratio={ratio}
        c={c}
        emptyHint={t.emptyThroneHint}
      />
    </section>
  );
}

function FeedRow({ f, c, locale }: { f: Challenge; c: Copy; locale: Locale }) {
  const h = (f.house ?? "gold") as House;
  const jester = f.player === JESTER_PLAYER_ID;
  const entry = jester ? jesterLine(f.joke, locale) : undefined;
  const label = entry?.label ?? f.label;
  return (
    <div className="vd-row" data-crowned={f.crowned}>
      <Avatar className="size-11 rounded-md after:rounded-md">
        {f.image_url ? (
          <AvatarImage src={f.image_url} alt="" className="rounded-md" />
        ) : null}
        <AvatarFallback
          className="rounded-md text-[15px] font-medium"
          style={{
            background: houseColor(jester ? null : h),
            color: jester || h === "gold" ? "#0D0B08" : "#F6EFE0",
          }}
        >
          {label.slice(0, 1)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="vd-row-l">
          {f.crowned ? (
            <Crown className="vd-row-crown" aria-label={c.newChampion} />
          ) : null}
          <bdi className="truncate">{label}</bdi>
        </p>
        <p className="vd-row-s">
          <bdi>{jester ? c.jester : (f.name ?? c.houseOf(c.house[h]))}</bdi>
          {f.joke ? (
            <>
              {" · "}
              <bdi>{entry?.joke ?? f.joke}</bdi>
            </>
          ) : null}
        </p>
      </div>
      <b className="vd-row-n vd-num">{f.score}</b>
    </div>
  );
}

function Feed({
  feed,
  c,
  loading,
  locale,
}: {
  feed: Challenge[];
  c: Copy;
  loading: boolean;
  locale: Locale;
}) {
  if (loading)
    return (
      <div className="flex flex-col gap-2">
        <span className="vd-skel vd-skel-row" />
        <span className="vd-skel vd-skel-row" />
      </div>
    );
  if (!feed.length) return <p className="vd-mini">{c.noCases}</p>;
  return (
    <AnimatedList delay={260} className="vd-feed">
      {[...feed].reverse().map((f) => (
        <FeedRow key={f.id} f={f} c={c} locale={locale} />
      ))}
    </AnimatedList>
  );
}

/* ---------- QR ---------- */
function StageJoin({
  c,
  t,
  code,
  title,
  lobby = false,
}: {
  c: Copy;
  t: T;
  code: string | null;
  title?: string | null;
  lobby?: boolean;
}) {
  const [host, setHost] = useState("");
  useEffect(() => setHost(window.location.host), []);
  return (
    <section className="vd-join" data-lobby={lobby} data-private={!!code}>
      {lobby && !code ? <p className="vd-join-t">{c.join}</p> : null}
      <RoomQr
        path={roomPath(code)}
        label={code ? t.roomQr : c.join}
        className="vd-qr"
      />
      <div className="min-w-0">
        {code ? (
          <>
            {title && lobby ? (
              <p className="vd-room-title">
                <bdi>{title}</bdi>
              </p>
            ) : null}
            <p className="vd-join-t">{t.roomCode}</p>
            <p className="vd-join-url vd-num">
              <bdi dir="ltr" translate="no">
                {code}
              </bdi>
            </p>
          </>
        ) : (
          <>
            {!lobby ? <p className="vd-join-t">{c.join}</p> : null}
            <p className="vd-join-url vd-num">
              <bdi dir="ltr" translate="no">
                {host}
              </bdi>
            </p>
          </>
        )}
        <p className="vd-join-hint">{c.joinHint}</p>
        {!code ? (
          <a
            className="vd-vote"
            href={VOTE_URL}
            target="_blank"
            rel="noreferrer"
          >
            {c.vote}
          </a>
        ) : null}
      </div>
    </section>
  );
}

/* ---------- desktop tower ---------- */
function Tower(
  props: VariantProps & {
    c: Copy;
    sound: boolean;
    setSound: (b: boolean) => void;
  },
) {
  const { throne, feed, c, locale, setLocale, sound, setSound } = props;
  const status = props.roomExpired ? "ended" : (throne?.status ?? "live");
  const active = status === "live";
  const jesterHolds =
    status !== "ended" && throne?.champion_player === JESTER_PLAYER_ID;
  const holdingHouse =
    status === "ended" || jesterHolds ? null : throne?.champion_house;
  return (
    <aside className="vd-tower" data-status={status}>
      <header className="flex items-center justify-between gap-3">
        <Logo locale={locale} className="vd-logo vd-logo-xl" />
        <div className="flex items-center gap-2">
          <LocaleMenu locale={locale} setLocale={setLocale} />
          <button
            type="button"
            className="vd-sound"
            aria-pressed={sound}
            aria-label={sound ? c.sound : c.soundOff}
            title={sound ? c.sound : c.soundOff}
            onClick={() => {
              const on = !sound;
              setSound(on);
              if (on) sfx.tick();
            }}
          >
            {sound ? (
              <Volume2 className="size-5" aria-hidden />
            ) : (
              <VolumeX className="size-5" aria-hidden />
            )}
          </button>
        </div>
      </header>

      {status !== "lobby" ? (
        <section className="vd-benches">
          {(["gold", "indigo"] as const).map((h) => (
            <div
              key={h}
              className="vd-bench"
              style={{ "--h": houseColor(h) } as CSSProperties}
              data-holds={holdingHouse === h}
            >
              <span className="vd-bench-name">{c.houseOf(c.house[h])}</span>
              <b className="vd-num">
                {h === "gold"
                  ? (throne?.gold_wins ?? 0)
                  : (throne?.indigo_wins ?? 0)}
              </b>
              <span className="vd-bench-sub">
                {holdingHouse === h ? (
                  <>
                    <Crown className="size-5" aria-hidden />
                    {c.holds}
                  </>
                ) : (
                  c.roundWins
                )}
              </span>
            </div>
          ))}
          {jesterHolds ? (
            <p className="vd-bench-sub col-span-2">
              <Crown className="size-5 shrink-0" aria-hidden />
              {c.jesterHolds}
            </p>
          ) : null}
        </section>
      ) : null}

      {active && (props.roomId === 1 || props.me || props.previewRanking) ? (
        <HallOfFame
          roomId={props.roomId}
          locale={locale}
          limit={3}
          className="vd-hof-wrap"
          previewRows={props.previewRanking}
        />
      ) : null}

      {active ? (
        <section className="vd-tower-feed">
          <h2 className="vd-h">{c.record}</h2>
          <div className="vd-tower-scroll">
            <Feed feed={feed} c={c} loading={!throne} locale={locale} />
          </div>
        </section>
      ) : null}

      {status !== "lobby" && status !== "ended" ? (
        <StageJoin c={c} t={props.t} code={props.roomCode} />
      ) : null}
    </aside>
  );
}

function Floaters({ reactions }: { reactions: Reaction[] }) {
  return (
    <div className="vd-floaters" aria-hidden="true">
      {reactions.map((r) => (
        <span
          key={r.id}
          className="vd-float"
          style={{ insetInlineStart: `${r.x * 92 + 4}%` }}
        >
          {r.type === "hail" ? (
            <Crown className="size-14" style={{ color: GOLD }} />
          ) : (
            <Tomato className="size-14" />
          )}
        </span>
      ))}
    </div>
  );
}

/* ---------- verdict: phone drawer ---------- */
function Bubble({
  scene,
  locale,
  big = false,
}: {
  scene: Scene;
  locale: Locale;
  big?: boolean;
}) {
  return (
    <div className="vd-bubble" data-big={big} data-tone={scene.tone}>
      {scene.title ? (
        <p className="vd-bubble-title">
          {scene.tone === "objection" ? (
            <span className="vd-objection">{scene.title}</span>
          ) : (
            scene.title
          )}
        </p>
      ) : null}
      {scene.line ? (
        <p className="vd-bubble-text">
          {scene.title ? (
            quote(scene.line, locale)
          ) : (
            <bdi dir="auto">{scene.line}</bdi>
          )}
        </p>
      ) : null}
    </div>
  );
}

function ShareButton({
  c,
  label,
  score,
}: {
  c: Copy;
  label: string;
  score: number;
}) {
  const [copied, setCopied] = useState(false);
  const onShare = async () => {
    const text = c.shareCrown(label, score);
    const url = window.location.origin;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: "What Beats This?", text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* share sheet dismissed */
    }
  };
  return (
    <button type="button" className="vd-btn-ghost vd-share" onClick={onShare}>
      {copied ? (
        <Check className="size-4" aria-hidden />
      ) : (
        <Share2 className="size-4" aria-hidden />
      )}
      {copied ? c.linkCopied : c.share}
    </button>
  );
}

function VerdictBody(
  props: VariantProps & { scene: Scene; c: Copy; big?: boolean },
) {
  const { phase, verdict: v, preview, c, scene, big } = props;
  return (
    <div className="vd-vbody" data-big={!!big}>
      {preview ? (
        <div
          className="vd-thumb"
          data-judging={phase === "judging"}
          data-sending={(phase === "judging" && props.sending) || undefined}
          data-kind={v?.kind ?? "none"}
        >
          {/* biome-ignore lint/performance/noImgElement: blob URL */}
          <img key={preview} src={preview} alt="" />
          {phase === "judging" ? (
            props.sending ? (
              <span className="vd-send" />
            ) : (
              <span className="vd-scan" />
            )
          ) : null}
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        {v?.kind === "verdict" && phase === "result" ? (
          <>
            <p className="vd-vlabel">
              <bdi>{v.label}</bdi>
            </p>
            <div className="vd-vs vd-num">
              <span className="vd-vs-n">
                <NumberTicker value={v.score} startValue={0} />
              </span>
              <span className="vd-mini">
                / {v.championScore + 3} {c.needed}
              </span>
            </div>
            <div className="vd-bar">
              <i
                style={{
                  width: `${Math.min(100, (v.score / (v.championScore + 3)) * 100)}%`,
                }}
              />
            </div>
            <p className="vd-mini mt-2">
              {c.shortBy(Math.max(0, v.championScore + 3 - v.score))}
            </p>
          </>
        ) : v?.kind === "rejected" ? (
          <p className="vd-mini">{c.objHint}</p>
        ) : v?.kind === "slow" ? (
          <p className="vd-mini">{c.slowHint}</p>
        ) : null}
        {scene.mood === "thinking" ? (
          <span className="vd-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        ) : null}
      </div>
    </div>
  );
}

function VerdictDrawer(
  props: VariantProps & {
    open: boolean;
    scene: Scene;
    c: Copy;
    onSnap: () => void;
  },
) {
  const { open, phase, verdict, reset, rtl, locale, scene, t, onSnap } = props;
  const closed = verdict?.kind === "closed";
  return (
    <Drawer
      open={open}
      onOpenChange={(o) => {
        if (!o && phase === "result") reset();
      }}
    >
      <DrawerContent
        dir={rtl ? "rtl" : "ltr"}
        lang={locale}
        className={`${FONTS} vd-sheet`}
      >
        <div className="vd-sheet-in">
          <div className="vd-judge-row">
            <JudgeMark
              mood={scene.mood}
              strike={scene.strike}
              size={88}
              className="vd-mark"
            />
            <DrawerTitle className="sr-only">
              {scene.title ?? scene.line}
            </DrawerTitle>
            <DrawerDescription render={<div />} className="flex-1 min-w-0">
              <Bubble scene={scene} locale={locale} />
            </DrawerDescription>
          </div>
          <VerdictBody {...props} />
          {phase === "result" ? (
            <div className="vd-actions">
              {!closed ? (
                <button type="button" className="vd-btn" onClick={onSnap}>
                  {t.again}
                </button>
              ) : null}
              <button type="button" className="vd-btn-ghost" onClick={reset}>
                {t.back}
              </button>
            </div>
          ) : null}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

/* ---------- verdict: stage ---------- */
function StageChallenger({
  name,
  house,
  c,
}: {
  name: string;
  house?: House;
  c: Copy;
}) {
  return (
    <p className="vd-stage-challenger">
      <bdi>{name}</bdi>
      {house ? (
        <HouseTag house={house} label={c.houseOf(c.house[house])} />
      ) : null}
    </p>
  );
}

function StageVerdict(props: VariantProps & { scene: Scene; c: Copy }) {
  const { scene, locale, verdict, me, c } = props;
  const challenger = verdict?.kind === "verdict" ? verdict : me;
  return (
    <section className="vd-stage-verdict" aria-live="polite">
      {challenger ? (
        <StageChallenger
          name={challenger.name}
          house={challenger.house}
          c={c}
        />
      ) : null}
      <div className="vd-judge-row">
        <JudgeMark
          mood={scene.mood}
          strike={scene.strike}
          size={168}
          className="vd-mark"
        />
        <Bubble scene={scene} locale={locale} big />
      </div>
      <VerdictBody {...props} big />
    </section>
  );
}

function StageRoomVerdict({
  v,
  c,
  t,
  locale,
}: {
  v: NonNullable<ReturnType<typeof useRoom>["lastVerdict"]>;
  c: Copy;
  t: T;
  locale: Locale;
}) {
  const rejected = v.kind === "rejected";
  const entry = v.name === JESTER_NAME ? jesterLine(v.joke, locale) : undefined;
  const scene: Scene = {
    mood: rejected ? "appalled" : v.crowned ? "delighted" : "stern",
    strike: !!v.crowned,
    title: rejected ? t.rejected : v.crowned ? c.newChampion : t.notEnough,
    line: entry?.joke ?? v.joke,
    tone: rejected ? "objection" : v.crowned ? "win" : "plain",
  };
  return (
    <section className="vd-stage-verdict" aria-live="polite">
      {rejected ? <p className="vd-stamp">{t.rejected}</p> : null}
      {v.name ? (
        <StageChallenger
          name={entry ? c.jester : v.name}
          house={v.house}
          c={c}
        />
      ) : null}
      <div className="vd-judge-row">
        <JudgeMark
          mood={scene.mood}
          strike={scene.strike}
          size={168}
          className="vd-mark"
        />
        <Bubble scene={scene} locale={locale} big />
      </div>
      {v.label ? (
        <p className="vd-stage-label">
          <bdi>{entry?.label ?? v.label}</bdi>{" "}
          <b className="vd-num">{v.score}</b>
        </p>
      ) : null}
    </section>
  );
}

/* ---------- moments ---------- */
function CrownedTakeover({
  v,
  preview,
  c,
  locale,
  championScore,
  controls,
}: {
  v: Pick<
    Extract<NonNullable<VariantProps["verdict"]>, { kind: "verdict" }>,
    "name" | "house" | "label" | "score" | "joke"
  >;
  preview: string | null;
  c: Copy;
  locale: Locale;
  championScore?: number;
  controls?: { onBack: () => void; onReact: (t: Reaction["type"]) => void };
}) {
  const delta =
    championScore === undefined ? null : Math.max(0, v.score - championScore);
  return (
    <div
      className="vd-take"
      data-stage={!controls}
      {...(controls
        ? {
            role: "dialog",
            "aria-modal": true,
            "aria-labelledby": "vd-crowned-t",
          }
        : { "aria-live": "polite" })}
      style={{ "--h": houseColor(v.house) } as CSSProperties}
    >
      {preview ? (
        // biome-ignore lint/performance/noImgElement: blob URL of the new champion
        <img src={preview} alt="" className="vd-img vd-take-img" />
      ) : null}
      <div className="vd-take-scrim" />
      <div className="vd-take-in">
        <JudgeMark mood="delighted" strike size={120} className="vd-mark" />
        <h2 id="vd-crowned-t" className="vd-take-title">
          {c.newChampion}
        </h2>
        {!controls ? (
          <p className="vd-take-winner">
            <bdi>{v.name}</bdi> <span aria-hidden="true">·</span>{" "}
            {c.houseOf(c.house[v.house])}
          </p>
        ) : null}
        <p className="vd-take-label">
          <bdi>{v.label}</bdi>
        </p>
        <div className="vd-take-score vd-num" dir="ltr">
          <span>
            <NumberTicker value={v.score} startValue={championScore ?? 0} />
          </span>
          {delta !== null ? (
            <span className="vd-delta" dir="ltr">
              +<NumberTicker value={delta} startValue={0} />
            </span>
          ) : null}
        </div>
        {controls ? <HouseTag house={v.house} label={v.name} /> : null}
        <p className="vd-take-joke">{quote(v.joke, locale)}</p>
        {controls ? (
          <>
            <ReactBar c={c} onReact={controls.onReact} />
            <div className="flex w-full items-center justify-center gap-2">
              <button
                type="button"
                className="vd-btn flex-1"
                onClick={controls.onBack}
              >
                {c.back}
              </button>
              <ShareButton c={c} label={v.label} score={v.score} />
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

function Buzzer({
  throne,
  house: h,
  c,
}: {
  throne: Throne;
  house: House | null;
  c: Copy;
}) {
  return (
    <div
      className="vd-buzzer"
      data-house={h ?? "none"}
      role="alert"
      style={{ "--h": h ? houseColor(h) : "#16130E" } as CSSProperties}
    >
      {h && throne.champion_image_url ? (
        <div className="vd-buzz-photo">
          {/* biome-ignore lint/performance/noImgElement: storage URL */}
          <img src={throne.champion_image_url} alt="" />
        </div>
      ) : null}
      <div className="vd-buzz-text">
        <JudgeMark mood="delighted" strike size={96} className="vd-buzz-mark" />
        <p className="vd-buzz-win">
          {h ? c.winsRound(c.house[h], throne.round_no) : c.noWinner}
        </p>
        {h && throne.champion_name ? (
          <p className="vd-buzz-sub">
            <bdi>{throne.champion_name}</bdi> ·{" "}
            <bdi>{throne.champion_label}</bdi>
          </p>
        ) : null}
        <p className="vd-buzz-tally vd-num">
          <span>
            {c.house.gold} {throne.gold_wins}
          </span>
          <span>
            {c.house.indigo} {throne.indigo_wins}
          </span>
        </p>
        <p className="vd-buzz-next">{c.next}</p>
      </div>
    </div>
  );
}

function NameEditor({
  me,
  c,
  t,
  submitLabel,
  saveName,
  onSaved,
  onCancel,
  children,
}: {
  me: Player;
  c: Copy;
  t: T;
  submitLabel: string;
  saveName: VariantProps["saveName"];
  onSaved: () => void;
  onCancel?: () => void;
  children?: ReactNode;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(me.name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<
    "invalidName" | "nameLocked" | "banned" | "nameSaveError" | null
  >(null);
  const fromMenu = !!onCancel;

  useEffect(() => {
    if (fromMenu) input.current?.focus();
  }, [fromMenu]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const trimmed = name.trim();
    const length = [...trimmed].length;
    if (length < 2 || length > 24 || /\p{Cc}/u.test(name)) {
      setError("invalidName");
      input.current?.focus();
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await saveName(trimmed);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(
        message === "invalid name"
          ? "invalidName"
          : message === "name locked by host"
            ? "nameLocked"
            : message === "banned"
              ? "banned"
              : "nameSaveError",
      );
      setSaving(false);
      return;
    }
    onSaved();
  }

  return (
    <form className="vd-name-editor" onSubmit={submit}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id}>{c.yourName}</label>
        <HouseTag house={me.house} label={c.houseOf(c.house[me.house])} />
      </div>
      <Input
        ref={input}
        id={id}
        type="text"
        dir="auto"
        className="vd-name-input"
        autoComplete="nickname"
        value={name}
        readOnly={saving}
        aria-invalid={error === "invalidName"}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => {
          setName(event.target.value);
          setError(null);
        }}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="vd-name-error">
          {t[error]}
        </p>
      ) : null}
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <button type="submit" className="vd-btn flex-1" disabled={saving}>
          {saving ? t.savingName : submitLabel}
        </button>
        {onCancel ? (
          <button
            type="button"
            className="vd-btn-ghost"
            disabled={saving}
            onClick={onCancel}
          >
            {t.cancel}
          </button>
        ) : null}
        {children}
      </div>
    </form>
  );
}

function Intro({
  c,
  me,
  law,
  t,
  onEnter,
  locale,
  setLocale,
  saveName,
  joinFailed,
  retryJoin,
}: Pick<
  VariantProps,
  | "me"
  | "law"
  | "t"
  | "locale"
  | "setLocale"
  | "saveName"
  | "joinFailed"
  | "retryJoin"
> & {
  c: Copy;
  onEnter: () => void;
}) {
  return (
    <div
      className="vd-intro"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vd-intro-t"
    >
      <div className="vd-intro-card">
        <div className="flex items-center gap-3">
          <JudgeMark mood="idle" size={52} className="vd-mark" />
          <h2 id="vd-intro-t" className="vd-intro-title">
            {c.introTitle}
          </h2>
        </div>
        <p className="vd-intro-pitch">{t.introPitch}</p>
        {law ? (
          <p className="vd-mini">
            {t.law}: <b className="vd-intro-law">{law}</b>
          </p>
        ) : null}
        <details className="vd-intro-rules">
          <summary>{t.howToPlay}</summary>
          <Rules c={c} />
        </details>
        <RoomCodeForm t={t} />
        {me ? (
          <NameEditor
            key={me.id}
            me={me}
            c={c}
            t={t}
            submitLabel={c.enter}
            saveName={(name) => {
              sfx.unlock();
              return saveName(name);
            }}
            onSaved={onEnter}
          >
            <LocaleMenu locale={locale} setLocale={setLocale} />
          </NameEditor>
        ) : (
          <div className="vd-name-editor" aria-busy={!joinFailed}>
            {joinFailed ? null : (
              <>
                <output className="vd-mini">{c.clerk}</output>
                <span className="vd-skel vd-skel-field" aria-hidden="true" />
              </>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-3">
              {joinFailed ? (
                <p role="alert" className="vd-name-error flex-1">
                  {t.nameLoadError}
                </p>
              ) : (
                <span
                  className="vd-skel vd-skel-btn flex-1"
                  aria-hidden="true"
                />
              )}
              {joinFailed ? (
                <button type="button" className="vd-btn" onClick={retryJoin}>
                  {t.retryName}
                </button>
              ) : null}
              <LocaleMenu locale={locale} setLocale={setLocale} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CourtMenu({
  open,
  onOpenChange,
  c,
  t,
  me,
  saveName,
  locale,
  setLocale,
  rtl,
  law,
  rounds,
  previewRanking,
  roomId,
  onOpenCourt,
}: {
  open: boolean;
  roomId: number;
  onOpenCourt: () => void;
  onOpenChange: (o: boolean) => void;
  c: Copy;
  t: T;
  me: VariantProps["me"];
  saveName: VariantProps["saveName"];
  locale: Locale;
  setLocale: (l: Locale) => void;
  rtl: boolean;
  law: string;
  rounds: VariantProps["rounds"];
  previewRanking: VariantProps["previewRanking"];
}) {
  const list = useMemo(() => rounds.slice(0, 3), [rounds]);
  const [editing, setEditing] = useState(false);
  const stopEditing = () => setEditing(false);
  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) stopEditing();
        onOpenChange(nextOpen);
      }}
    >
      <SheetContent
        side="bottom"
        dir={rtl ? "rtl" : "ltr"}
        lang={locale}
        className={`${FONTS} vd-sheet vd-menu`}
      >
        <SheetTitle className="vd-menu-title">{c.menu}</SheetTitle>
        {editing && me ? (
          <NameEditor
            key={me.id}
            me={me}
            c={c}
            t={t}
            submitLabel={t.saveName}
            saveName={saveName}
            onSaved={stopEditing}
            onCancel={stopEditing}
          />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <NamePlate me={me} c={c} onOpen={me ? onOpenCourt : undefined} />
            {me ? (
              <button
                type="button"
                className="vd-btn-ghost"
                onClick={() => setEditing(true)}
              >
                {t.changeName}
              </button>
            ) : null}
          </div>
        )}
        <SheetDescription className="vd-mini">
          {law ? `${t.law}: ${law}` : c.loading}
        </SheetDescription>
        <RoomCodeForm t={t} />
        <Rules c={c} />
        {open && (roomId === 1 || me || previewRanking) ? (
          <HallOfFame
            roomId={roomId}
            locale={locale}
            limit={5}
            meName={me?.name}
            className="vd-hof-wrap"
            previewRows={previewRanking}
          />
        ) : null}
        {list.length ? (
          <div className="flex flex-col gap-2">
            <h3 className="vd-h">{c.lastRounds}</h3>
            {list.map((r) => (
              <div key={r.id} className="vd-past">
                <span className="vd-num vd-mini">
                  {c.round} {r.round_no}
                </span>
                {r.winner_house ? (
                  <HouseTag
                    house={r.winner_house}
                    label={r.winner_name ?? c.house[r.winner_house]}
                  />
                ) : (
                  <span className="vd-mini">{c.noWinner}</span>
                )}
                {r.winner_label ? (
                  <span className="vd-past-l">
                    <bdi>{r.winner_label}</bdi>{" "}
                    <b className="vd-num">{r.winner_score}</b>
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-3">
          <span className="vd-mini">{c.language}</span>
          <LocaleMenu locale={locale} setLocale={setLocale} />
        </div>
        <a className="vd-vote" href={VOTE_URL} target="_blank" rel="noreferrer">
          {c.vote}
        </a>
      </SheetContent>
    </Sheet>
  );
}

/* ---------- my court ---------- */
/** m:ss under an hour, then "1 h 10 m" in the locale's units. */
function throneTime(s: number, c: Copy) {
  const secs = Math.max(0, Math.round(s));
  if (secs < 3600)
    return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  return c.hm(Math.floor(secs / 3600), Math.floor((secs % 3600) / 60));
}

/** The caller's own stats; refetched on open and after their own verdict. */
function useMyCourt(
  roomId: number,
  open: boolean,
  refreshKey: object | null,
  preview: MyCourt | undefined,
) {
  // Keyed by room so a room switch never shows the previous room's stats.
  const [data, setData] = useState<{ room: number; court: MyCourt } | null>(
    null,
  );
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: refreshKey and attempt are refetch triggers
  useEffect(() => {
    if (!open || preview) return;
    let live = true;
    setFailed(false);
    supabase.rpc("my_court", { p_room: roomId }).then(({ data, error }) => {
      if (!live) return;
      // game is null when this room is not readable for the caller: show the error, not a skeleton.
      if (error || !data || !(data as MyCourt).game) setFailed(true);
      else setData({ room: roomId, court: data as MyCourt });
    });
    return () => {
      live = false;
    };
  }, [open, preview, roomId, refreshKey, attempt]);
  return {
    court: preview ?? (data?.room === roomId ? data.court : null),
    failed: !preview && failed,
    retry: () => setAttempt((n) => n + 1),
  };
}

function BestObject({ best, c }: { best: CourtBest; c: Copy }) {
  // A missing or expired photo falls back to the Judge's mark.
  const [broken, setBroken] = useState<string | null>(null);
  return (
    <figure className="vd-best">
      <div className="vd-best-img">
        {best.image_url && broken !== best.image_url ? (
          // biome-ignore lint/performance/noImgElement: storage URL
          <img
            src={best.image_url}
            alt=""
            onError={() => setBroken(best.image_url)}
          />
        ) : (
          <LogoMark className="vd-best-mark" />
        )}
      </div>
      <figcaption className="min-w-0 flex-1">
        <span className="vd-h">{c.bestObject}</span>
        <span className="vd-best-l">
          <bdi>{best.label}</bdi>
        </span>
      </figcaption>
      <b className="vd-best-n vd-num">{best.score}</b>
    </figure>
  );
}

function CourtSheet({
  open,
  onOpenChange,
  c,
  t,
  me,
  roomId,
  saveName,
  locale,
  rtl,
  law,
  ownVerdict,
  preview,
  canSnap,
  onSnap,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  c: Copy;
  t: T;
  me: Player;
  roomId: number;
  saveName: VariantProps["saveName"];
  locale: Locale;
  rtl: boolean;
  law: string;
  ownVerdict: object | null;
  preview: MyCourt | undefined;
  canSnap: boolean;
  onSnap: () => void;
}) {
  const { court, failed, retry } = useMyCourt(
    roomId,
    open,
    ownVerdict,
    preview,
  );
  const [editing, setEditing] = useState(false);
  const stopEditing = () => setEditing(false);
  const game = court?.game;
  const all = court?.all_time;
  const fresh = !!game && game.entries === 0;
  const wins = court?.house_wins;
  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) stopEditing();
        onOpenChange(nextOpen);
      }}
    >
      <SheetContent
        side="bottom"
        dir={rtl ? "rtl" : "ltr"}
        lang={locale}
        className={`${FONTS} vd-sheet vd-menu vd-court`}
      >
        <SheetTitle className="vd-h vd-court-title">{c.myCourt}</SheetTitle>
        {editing ? (
          <NameEditor
            key={me.id}
            me={me}
            c={c}
            t={t}
            submitLabel={t.saveName}
            saveName={saveName}
            onSaved={stopEditing}
            onCancel={stopEditing}
          />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <NamePlate me={me} c={c} />
            <button
              type="button"
              className="vd-btn-ghost"
              onClick={() => setEditing(true)}
            >
              {t.changeName}
            </button>
          </div>
        )}

        {failed && !court ? (
          <div className="vd-court-error" role="alert">
            <p>{c.courtError}</p>
            <button type="button" className="vd-btn-ghost" onClick={retry}>
              {c.retry}
            </button>
          </div>
        ) : !game || !all || !wins ? (
          <output className="vd-court-skel" aria-busy="true">
            <span className="sr-only">{c.loading}</span>
            <span className="vd-skel w-1/3" aria-hidden="true" />
            <span className="vd-skel vd-skel-stat" aria-hidden="true" />
            <span className="vd-skel vd-skel-row" aria-hidden="true" />
          </output>
        ) : (
          <div className="vd-court-body">
            <section className="vd-court-game">
              <div className="vd-court-head">
                <h3 className="vd-h">{c.thisGame}</h3>
                {!fresh ? (
                  <span className="vd-rank vd-num">
                    {game.rank ? c.rankOf(game.rank, game.players) : c.unranked}
                  </span>
                ) : null}
              </div>
              {fresh ? (
                <div className="vd-court-empty">
                  <p className="vd-court-empty-t">{c.noEntries}</p>
                  {law ? (
                    <button
                      type="button"
                      className="vd-btn"
                      onClick={onSnap}
                      disabled={!canSnap}
                    >
                      {t.snapSomething} <bdi>{law}</bdi>
                    </button>
                  ) : null}
                </div>
              ) : (
                <>
                  <dl className="vd-court-big">
                    <div>
                      <dt>{c.crowns}</dt>
                      <dd className="vd-num">
                        <Crown className="vd-court-crown" aria-hidden />
                        {game.crowns}
                      </dd>
                    </div>
                    <div>
                      <dt>{c.onThrone}</dt>
                      <dd className="vd-num">
                        <bdi>{throneTime(game.seconds_on_throne, c)}</bdi>
                      </dd>
                    </div>
                  </dl>
                  <dl className="vd-court-small">
                    <div>
                      <dt>{c.roundsWon}</dt>
                      <dd className="vd-num">{game.rounds_won}</dd>
                    </div>
                    <div>
                      <dt>{c.entries}</dt>
                      <dd className="vd-num">{game.entries}</dd>
                    </div>
                  </dl>
                  {game.best ? <BestObject best={game.best} c={c} /> : null}
                </>
              )}
            </section>

            {all.entries > 0 ? (
              <section className="vd-court-all">
                <h3 className="vd-h">{c.allTime}</h3>
                <dl className="vd-court-row">
                  <div>
                    <dt>{c.crowns}</dt>
                    <dd className="vd-num">{all.crowns}</dd>
                  </div>
                  <div>
                    <dt>{c.onThrone}</dt>
                    <dd className="vd-num">
                      <bdi>{throneTime(all.seconds_on_throne, c)}</bdi>
                    </dd>
                  </div>
                  <div>
                    <dt>{c.roundsWon}</dt>
                    <dd className="vd-num">{all.rounds_won}</dd>
                  </div>
                  <div>
                    <dt>{c.entries}</dt>
                    <dd className="vd-num">{all.entries}</dd>
                  </div>
                </dl>
              </section>
            ) : null}

            <section className="vd-court-houses">
              <h3 className="vd-h">{c.houseScore}</h3>
              <div className="vd-court-tally">
                {(["gold", "indigo"] as const).map((h) => (
                  <div
                    key={h}
                    className="vd-court-house"
                    data-mine={h === me.house || undefined}
                    style={{ "--h": houseColor(h) } as CSSProperties}
                  >
                    <span className="vd-court-house-n">
                      <i aria-hidden="true" />
                      {c.house[h]}
                      {h === me.house ? (
                        <span className="vd-court-yours">{c.yourHouse}</span>
                      ) : null}
                    </span>
                    <b className="vd-num">{wins[h]}</b>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
        {/* "Save my profile" (email link) lands next to this line later. */}
        <SheetDescription className="vd-mini vd-court-foot">
          {c.onThisPhone}
        </SheetDescription>
      </SheetContent>
    </Sheet>
  );
}

/* ---------- styles ---------- */
const CSS = `
.vd, .vd-sheet{
  --ink:#0D0B08; --ink-2:#16130E; --ink-3:#201C15; --cream:#F6EFE0; --dim:rgba(246,239,224,.8);
  --line:rgba(246,239,224,.1); --gold:${GOLD}; --indigo:${INDIGO}; --oxblood:${OXBLOOD};
  --ease-out:cubic-bezier(0.23,1,0.32,1);
  --mono:var(--vd-mono),ui-monospace,monospace;
  --sans:var(--vd-sans),var(--vd-ar),system-ui,sans-serif;
  --font-brand:var(--vd-sans); --font-brand-ar:var(--vd-ar);
  font-family:var(--sans); color:var(--cream); color-scheme:dark; -webkit-tap-highlight-color:transparent;
}
.vd[dir=rtl], .vd-sheet[dir=rtl]{ --sans:var(--vd-ar),var(--vd-sans),system-ui,sans-serif; }
.vd{ min-height:100dvh; background:var(--ink); }
.vd ::selection, .vd-sheet ::selection{ background:var(--gold); color:var(--ink); }
.vd :focus-visible, .vd-sheet :focus-visible{ outline:2px solid var(--gold); outline-offset:3px; }
.vd-num{ font-family:var(--mono); font-variant-numeric:tabular-nums; }
.vd-mini{ font-size:13px; color:var(--dim); }
.vd-h{ margin:0 0 10px; font-size:13px; font-weight:500; color:var(--dim); }
.vd-logo{ font-size:15px; color:var(--cream); }
.vd-logo-xl{ font-size:24px; }

/* court status */
.vd-phone[data-status]{ height:auto; min-height:100svh; }
.vd-phone[data-status] .vd-hud{ position:relative; min-height:100svh; padding-block-end:40px; }
.vd-status{ display:flex; flex-direction:column; justify-content:center; gap:24px; flex:1; padding-block:24px; }
.vd-status h1{ margin:12px 0 0; font-size:clamp(32px,8vw,48px); font-weight:600; line-height:1.15; text-wrap:balance; }
[dir=rtl] .vd-status h1{ line-height:1.35; }
.vd-status p{ margin-block:8px 0; color:var(--dim); }
.vd-lobby-player{ display:flex; flex-direction:column; align-items:flex-start; gap:6px; margin-block:18px 26px; }
.vd-lobby-player strong{ color:var(--gold); font-size:18px; }
.vd-lobby-player > bdi{ font-size:28px; line-height:1.2; max-inline-size:100%; overflow-wrap:anywhere; }
.vd-status-ranking{ width:min(100%,36rem); }
.vd-stage-photo:has(.vd-status){ overflow:auto; }
.vd-stage .vd-status{ min-height:100%; padding:clamp(32px,5vw,80px); }
.vd-stage .vd-status h1{ font-size:clamp(48px,5vw,80px); }
.vd-stage .vd-status p, .vd-stage .vd-status .vd-h, .vd-stage .vd-hof-row{ font-size:22px; }
.vd-stage .vd-status .vd-status-clock{ margin:0; font-size:48px; color:var(--gold); }
.vd-stage[data-status=lobby]{ grid-template-columns:minmax(0,1fr); grid-template-rows:auto minmax(0,1fr); }
.vd-stage[data-status=lobby] .vd-stage-photo{ grid-row:2; }
.vd-stage[data-status=lobby] .vd-tower{ grid-row:1; border-inline-start:0; }
.vd-stage .vd-status[data-status=lobby]{ align-items:center; text-align:center; padding:24px 32px; }
.vd-stage .vd-status[data-status=lobby] h1{ font-size:clamp(32px,3vw,48px); }
.vd-join[data-lobby=true]{ flex-direction:column; gap:12px; border:0; padding:0; }
.vd-join[data-lobby=true] .vd-qr{ width:42vh; height:42vh; }
.vd-status .vd-join[data-lobby=true] .vd-join-url{ margin:0; font-size:48px; color:var(--gold); }
.vd-stage .vd-status .vd-join[data-lobby=true][data-private=true]{ flex-direction:row; gap:clamp(28px,5vw,80px); text-align:start; }
.vd-status .vd-join[data-lobby=true][data-private=true] .vd-qr{ inline-size:min(40vh,28vw); block-size:auto; aspect-ratio:1; }
.vd-stage .vd-status .vd-join[data-lobby=true][data-private=true] .vd-join-url{ font-size:clamp(54px,9vw,144px); line-height:1.05; }
.vd-stage .vd-status .vd-room-title{ max-inline-size:24ch; margin-block-end:20px; overflow-wrap:anywhere; color:var(--cream); }

/* judge mark */
.vd-judge{ color:var(--gold); overflow:visible; flex:none; --seam:var(--ink); }
.vd-judge .vd-blade{ transform:translateX(var(--ap)); transition:transform 380ms var(--ease-out); }
.vd-judge .vd-blade-fill{ fill:currentColor; transition:fill 200ms ease; }
.vd-judge .vd-seam{ stroke:var(--seam); stroke-width:.9; }
.vd-judge .vd-glint{ fill:var(--cream); opacity:.85; }
.vd-judge .vd-iris{ transform-box:view-box; transform-origin:${CX}px ${CY}px; }
.vd-judge .vd-crownpart{ transition:transform 420ms var(--ease-out); }
.vd-judge .vd-shock{ fill:none; stroke:currentColor; stroke-width:1.2; opacity:0; transform-box:view-box; transform-origin:${CX}px ${CY}px; }
.vd-judge[data-mood=idle] .vd-blade{ animation:vd-blink 6s infinite; }
.vd-judge[data-mood=thinking] .vd-iris{ animation:vd-spin 6s linear infinite; }
.vd-judge[data-mood=delighted] .vd-crownpart{ transform:translateY(-2.4px); }
.vd-judge[data-mood=appalled] .vd-blade{ transition-duration:120ms; }
.vd-judge[data-mood=appalled] .vd-blade-fill{ fill:var(--oxblood); }
.vd-judge[data-mood=appalled] .vd-glint{ opacity:0; }
.vd-judge[data-mood=asleep]{ opacity:.72; }
.vd-judge[data-strike=true]{ animation:vd-strike 520ms var(--ease-out) 2; transform-origin:center; }
.vd-judge[data-strike=true] .vd-shock{ animation:vd-shock 520ms ease-out 2; }
@keyframes vd-blink{ 0%,92%,100%{ transform:translateX(var(--ap)); } 95%{ transform:translateX(.6px); } }
@keyframes vd-spin{ to{ transform:rotate(360deg); } }
@keyframes vd-strike{ 0%{ transform:scale(1); } 30%{ transform:scale(1.14); } 60%{ transform:scale(.95); } 100%{ transform:scale(1); } }
@keyframes vd-shock{ 0%,25%{ opacity:0; transform:scale(.7); } 35%{ opacity:.9; } 100%{ opacity:0; transform:scale(1.5); } }

/* phone */
.vd-phone{ position:relative; height:100svh; overflow:hidden; isolation:isolate; }
.vd-sensor{ position:absolute; inset:0; overflow:hidden; background:var(--ink); }
.vd-img{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
.vd-void{ position:absolute; inset:0; display:grid; place-content:center; justify-items:center; gap:20px; padding:32px; text-align:center; background:radial-gradient(70% 50% at 50% 45%, #1d1913, var(--ink)); }
.vd-void-mark{ width:140px; color:rgba(232,185,74,.16); }
.vd-scrim{ position:absolute; inset:0; background:linear-gradient(to bottom, rgba(13,11,8,.78) 0%, rgba(13,11,8,0) 34%, rgba(13,11,8,0) 44%, rgba(13,11,8,.92) 100%); }
.vd-hud{ position:absolute; inset:0; display:flex; flex-direction:column; gap:10px;
  padding:calc(env(safe-area-inset-top) + 10px) 16px calc(env(safe-area-inset-bottom) + 190px); }
.vd-top{ display:flex; align-items:center; justify-content:space-between; gap:12px; min-height:44px; }
.vd-icon-btn{ width:44px; height:44px; border-radius:50%; display:grid; place-items:center; background:rgba(13,11,8,.6); color:var(--cream); transition:transform 160ms var(--ease-out); }
.vd-icon-btn:active{ transform:scale(.95); }

.vd-law{ display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 14px; background:rgba(13,11,8,.7); border-block:1px solid var(--accent); backdrop-filter:blur(6px); }
.vd-law-text{ margin:0; font-size:26px; font-weight:600; line-height:1.1; letter-spacing:-.01em; text-wrap:balance; }
[dir=rtl] .vd-law-text{ letter-spacing:0; line-height:1.4; font-weight:700; }
.vd-law-wins{ font-weight:400; color:var(--dim); }
.vd-law-meta{ display:inline-flex; align-items:center; gap:10px; font-size:15px; letter-spacing:.02em; color:var(--dim); white-space:nowrap; }
.vd-law-meta b{ color:var(--cream); font-weight:600; }
.vd-wild{ padding:3px 10px; border-radius:999px; background:rgba(232,185,74,.14); color:var(--gold, #E8B94A); font-size:13px; font-weight:600; }
.vd-pips{ display:inline-flex; gap:3px; }
.vd-pips i{ width:6px; height:6px; border-radius:50%; background:rgba(246,239,224,.25); }
.vd-pips i[data-on=true]{ background:var(--cream); }

.vd-badge{ display:flex; align-items:center; gap:10px; max-width:88%; padding:6px 14px 6px 6px; border-radius:999px; background:rgba(13,11,8,.66); backdrop-filter:blur(6px); align-self:flex-start; }
[dir=rtl] .vd-badge{ padding:6px 6px 6px 14px; }
.vd-badge p{ margin:0; font-size:14px; line-height:1.35; color:var(--cream); display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }

.vd-champ{ display:flex; flex-direction:column; gap:10px; }
.vd-defences{ padding:4px 10px; border-radius:999px; font-size:15px; font-weight:600; color:var(--cream); background:var(--ink-2); }
.vd-label{ margin:0; font-size:30px; font-weight:600; line-height:1.1; text-wrap:balance; }
.vd-tag{ align-self:flex-start; white-space:nowrap; display:inline-flex; align-items:center; gap:8px; height:30px; padding:0 12px; border-radius:999px; font-size:14px; background:rgba(13,11,8,.66); color:var(--cream); max-width:100%; }
.vd-tag i{ width:8px; height:8px; border-radius:50%; background:var(--h); flex:none; }
.vd-tag bdi{ overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }

.vd-score{ display:flex; align-items:center; gap:18px; }
.vd-score-ring{ position:relative; display:grid; place-items:center; flex:none; }
.vd-score-ring .vd-ring{ position:absolute; inset:0; transform:rotate(-90deg); }
[dir=rtl] .vd-score-ring .vd-ring{ transform:rotate(-90deg) scaleY(-1); }
.vd-ring-bar{ transition:stroke-dashoffset 900ms linear, stroke 300ms ease; }
.vd-score-n{ font-size:42px; font-weight:500; line-height:1; letter-spacing:-.03em; }
.vd-score[data-big=true] .vd-score-n{ font-size:80px; }
.vd-score[data-big=true]{ gap:24px; padding-bottom:40px; }
.vd-melt{ position:absolute; bottom:-22px; inset-inline:-30px; display:flex; justify-content:center; align-items:center; gap:4px; font-size:13px; color:var(--dim); white-space:nowrap; }
.vd-score[data-big=true] .vd-melt{ bottom:-36px; font-size:22px; }
.vd-drip{ width:12px; height:12px; color:var(--gold); fill:var(--gold); animation:vd-drip 1.2s ease-in infinite; }
.vd-score[data-big=true] .vd-drip{ width:20px; height:20px; }
@keyframes vd-drip{ 0%{ transform:translateY(-2px); opacity:1; } 100%{ transform:translateY(4px); opacity:.25; } }
.vd-beat{ display:flex; flex-direction:column; line-height:1; gap:4px; font-size:15px; color:var(--dim); }
.vd-beat b{ font-size:44px; font-weight:500; color:var(--gold); }
.vd-beat-any{ font-size:17px; color:var(--cream); max-width:22ch; line-height:1.3; }
.vd-score[data-big=true] .vd-beat{ font-size:24px; }
.vd-score[data-big=true] .vd-beat b{ font-size:80px; }
.vd-score[data-big=true] .vd-beat-any{ font-size:30px; }

/* record */
.vd-record{ padding:20px 16px calc(env(safe-area-inset-bottom) + 160px); background:var(--ink); }
.vd-feed{ gap:8px !important; align-items:stretch !important; }
.vd-row{ display:flex; align-items:center; gap:12px; padding:8px; border-radius:12px; background:var(--ink-2); }
.vd-row[data-crowned=true]{ background:color-mix(in oklab, var(--gold) 12%, var(--ink-2)); }
.vd-row-l{ margin:0; display:flex; align-items:center; gap:6px; font-size:15px; font-weight:500; min-width:0; }
.vd-row-crown{ width:16px; height:16px; flex:none; color:var(--gold); }
.vd-row-s{ margin:0; font-size:13px; color:var(--dim); display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; text-wrap:pretty; }
.vd-row-n{ font-size:24px; font-weight:500; min-width:2.5ch; text-align:end; }
.vd-react{ display:flex; gap:8px; margin-bottom:12px; }
.vd-react button{ flex:1; height:44px; display:inline-flex; align-items:center; justify-content:center; gap:8px; white-space:nowrap; border-radius:999px; background:var(--ink-3); color:var(--cream); font-size:15px; transition:transform 160ms var(--ease-out); }
.vd-react button:active{ transform:scale(.96); }
.vd-react button[data-pop=true] svg{ animation:vd-pop 380ms var(--ease-out); }
@keyframes vd-pop{ 0%{ transform:scale(1); } 40%{ transform:scale(1.45) rotate(-8deg); } 100%{ transform:scale(1); } }

/* shutter */
.vd-bottom{ position:fixed; inset-inline:0; bottom:0; z-index:20; display:grid; grid-template-columns:1fr; justify-items:center; align-items:center; gap:8px;
  padding:28px 16px calc(env(safe-area-inset-bottom) + 14px); background:linear-gradient(to top, var(--ink) 55%, rgba(13,11,8,0)); }
@media (min-width:1024px){ .vd-bottom{ display:none; } }
.vd-slot{ display:flex; min-width:0; }
.vd-slot-end{ justify-content:flex-end; }
.vd-shutter-wrap{ display:flex; flex-direction:column; align-items:center; gap:4px; }
.vd-shutter{ position:relative; width:92px; height:92px; display:grid; place-items:center; border-radius:50%; transition:transform 160ms var(--ease-out); }
.vd-shutter .vd-ring{ position:absolute; inset:0; transform:rotate(-90deg); }
[dir=rtl] .vd-shutter .vd-ring{ transform:rotate(-90deg) scaleY(-1); }
.vd-shutter:active:not(:disabled){ transform:scale(.95); }
.vd-shutter:disabled{ opacity:.5; }
.vd-disc{ position:relative; width:70px; height:70px; border-radius:50%; background:var(--cream); box-shadow:inset 0 0 0 3px var(--ink); }
/* Capture: an iris closes over the disc and reopens (replaces the full-screen flash). */
.vd-disc::after{ content:""; position:absolute; inset:0; border-radius:50%; background:var(--ink); transform:scale(0); }
.vd-disc[data-shot=true]{ animation:vd-press 280ms var(--ease-out); }
.vd-disc[data-shot=true]::after{ animation:vd-iris 280ms var(--ease-out); }
@keyframes vd-press{ 40%{ transform:scale(.86); } }
@keyframes vd-iris{ 40%{ transform:scale(.72); } }
.vd-shutter-row{ display:grid; grid-template-columns:1fr auto 1fr; align-items:center; width:100%; max-width:360px; }
.vd-shutter-row > .vd-shutter{ grid-column:2; }
.vd-gallery{ grid-column:1; grid-row:1; justify-self:center; display:flex; flex-direction:column; align-items:center; gap:4px; min-width:56px; padding:4px; color:var(--cream); transition:transform 160ms var(--ease-out); }
.vd-gallery-icon{ display:grid; place-items:center; width:48px; height:48px; border-radius:14px; background:var(--ink-3); box-shadow:inset 0 0 0 1px var(--line); }
.vd-gallery-label{ font-size:12px; color:var(--dim); }
.vd-gallery:active:not(:disabled){ transform:scale(.94); }
.vd-gallery:disabled{ opacity:.5; }
.vd-gallery:focus-visible{ outline:2px solid var(--gold); outline-offset:2px; border-radius:16px; }
.vd-shutter[data-urgent=true] .vd-disc{ background:var(--gold); }
.vd-snap-label{ font-size:17px; font-weight:600; color:var(--cream); text-align:center; text-wrap:balance; }
.vd-snap-label > bdi{ color:var(--gold); }
.vd-snap-target{ white-space:nowrap; }
.vd-record-meta{ display:flex; align-items:center; justify-content:space-between; gap:16px; margin-block:16px 24px; }
.vd-record-meta .vd-tally{ flex:none; }
.vd-secs{ font-size:13px; color:var(--dim); }
.vd-secs[data-urgent=true]{ color:var(--gold); }
.vd-tally{ display:inline-flex; align-items:center; gap:6px; font-size:15px; height:30px; padding:0 10px; border-radius:999px; background:var(--ink-3); }
.vd-tally i{ width:8px; height:8px; border-radius:50%; }

/* skeleton */
.vd-skel-block{ display:flex; flex-direction:column; gap:12px; align-items:flex-start; }
.vd-skel{ display:block; height:14px; border-radius:7px; background:rgba(246,239,224,.1); }
.vd-skel-law{ height:24px; width:55%; }
.vd-skel-row{ height:60px; width:100%; border-radius:12px; }
.vd-skel-name{ height:26px; width:60%; border-radius:8px; }
.vd-skel-field{ height:44px; width:100%; border-radius:10px; }
.vd-skel-btn{ height:48px; border-radius:999px; }

.vd-flash{ position:fixed; inset:0; z-index:70; background:var(--cream); pointer-events:none; animation:vd-flash 420ms ease-out forwards; }
@keyframes vd-flash{ from{ opacity:.85; } to{ opacity:0; } }

/* sheets */
[data-slot=drawer-overlay]:has(~ [data-slot=drawer-viewport] .vd-sheet), body:has(.vd) [data-slot=drawer-overlay]{ backdrop-filter:none !important; background:rgba(0,0,0,.35) !important; }
.vd-sheet{ background:var(--ink-2) !important; color:var(--cream) !important; border-color:var(--line) !important; --drawer-bleed-background:var(--ink-2); }
.vd-sheet-in{ display:flex; flex-direction:column; gap:16px; padding:20px 20px calc(env(safe-area-inset-bottom) + 20px); }
.vd-judge-row{ display:flex; align-items:center; gap:14px; }
.vd-bubble{ position:relative; background:var(--cream); color:var(--ink); border-radius:16px; padding:12px 16px; }
.vd-bubble::before{ content:""; position:absolute; top:50%; inset-inline-start:-6px; width:14px; height:14px; margin-top:-7px; background:var(--cream); transform:rotate(45deg); border-radius:2px; }
.vd-bubble-title{ position:relative; margin:0 0 4px; font-size:22px; font-weight:700; line-height:1.15; }
.vd-bubble[data-tone=win] .vd-bubble-title{ color:#8a6410; }
.vd-bubble-text{ position:relative; margin:0; font-size:16px; line-height:1.4; text-wrap:pretty; }
.vd-bubble[data-big=true]{ padding:22px 28px; border-radius:22px; max-width:760px; }
.vd-bubble[data-big=true] .vd-bubble-title{ font-size:44px; }
.vd-bubble[data-big=true] .vd-bubble-text{ font-size:30px; }
.vd-objection{ display:inline-block; background:var(--oxblood); color:var(--cream); padding:2px 12px; border-radius:6px; transform:rotate(-2deg); }
.vd-vbody{ display:flex; gap:16px; align-items:flex-start; }
.vd-thumb{ position:relative; flex:none; width:96px; height:120px; border-radius:12px; overflow:hidden; background:var(--ink-3); }
.vd-vbody[data-big=true] .vd-thumb{ width:200px; height:240px; }
.vd-thumb img{ width:100%; height:100%; object-fit:cover; animation:vd-develop 300ms var(--ease-out); }
@keyframes vd-develop{ from{ opacity:0; transform:scale(1.06); } }
.vd-thumb[data-sending=true] img{ opacity:.7; transition:opacity 200ms var(--ease-out); }
.vd-send{ position:absolute; inset-inline:0; bottom:0; height:3px; overflow:hidden; background:rgba(246,239,224,.18); }
.vd-send::after{ content:""; position:absolute; inset-block:0; inset-inline-start:0; width:40%; background:var(--gold); animation:vd-send 1.1s ease-in-out infinite; }
[dir=rtl] .vd-send::after{ animation-name:vd-send-rtl; }
@keyframes vd-send{ from{ transform:translateX(-100%); } to{ transform:translateX(250%); } }
@keyframes vd-send-rtl{ from{ transform:translateX(100%); } to{ transform:translateX(-250%); } }
.vd-thumb[data-kind=rejected] img{ filter:grayscale(1) brightness(.55); }
.vd-thumb[data-kind=recess] img, .vd-thumb[data-kind=slow] img{ opacity:.5; }
.vd-scan{ position:absolute; inset-inline:0; top:0; height:2px; background:var(--gold); animation:vd-scan 1.4s ease-in-out infinite alternate; }
@keyframes vd-scan{ to{ transform:translateY(118px); } }
.vd-vlabel{ margin:0; font-size:22px; font-weight:600; line-height:1.2; }
.vd-vbody[data-big=true] .vd-vlabel{ font-size:40px; }
.vd-vs{ display:flex; align-items:baseline; gap:10px; margin-top:4px; }
.vd-vs-n{ font-size:56px; font-weight:500; line-height:1; }
.vd-vbody[data-big=true] .vd-vs-n{ font-size:112px; }
.vd-vbody[data-big=true] .vd-mini{ font-size:22px; }
.vd-bar{ height:6px; border-radius:999px; background:rgba(246,239,224,.14); overflow:hidden; margin-top:8px; }
.vd-bar i{ display:block; height:100%; background:var(--cream); border-radius:inherit; }
.vd-dots{ display:inline-flex; gap:6px; padding-top:12px; }
.vd-dots i{ width:8px; height:8px; border-radius:50%; background:var(--cream); animation:vd-dot 1s ease-in-out infinite; }
.vd-dots i:nth-child(2){ animation-delay:.15s; } .vd-dots i:nth-child(3){ animation-delay:.3s; }
@keyframes vd-dot{ 0%,100%{ opacity:.25; } 50%{ opacity:1; } }
.vd-actions{ display:flex; gap:10px; }
.vd-btn{ height:48px; padding:0 22px; border-radius:999px; background:var(--cream); color:var(--ink); font-size:16px; font-weight:600; transition:transform 160ms var(--ease-out), background-color 160ms ease; }
.vd-actions .vd-btn{ flex:1; }
.vd-btn:hover{ background:#fff; }
.vd-btn:active{ transform:scale(.97); }
.vd-btn-ghost{ height:48px; padding:0 18px; border-radius:999px; background:var(--ink-3); color:var(--cream); font-size:15px; }
.vd-menu{ padding:20px 20px calc(env(safe-area-inset-bottom) + 20px); gap:16px !important; border-radius:20px 20px 0 0; max-height:88dvh; overflow-y:auto; }
@media (min-width:1024px){ .vd-menu{ max-width:520px; margin-inline:auto; } }
.vd-menu-title{ font-family:var(--sans) !important; font-size:22px !important; font-weight:600 !important; color:var(--cream) !important; }
.vd-past{ display:flex; align-items:center; flex-wrap:wrap; gap:10px; }
.vd-past-l{ font-size:15px; }
.vd-vote{ font-size:13px; color:var(--dim); text-decoration:underline; text-underline-offset:3px; text-decoration-color:rgba(246,239,224,.3); }
.vd-vote:hover{ color:var(--cream); }

/* rules + plate */
.vd-rules{ margin:0; padding:0; list-style:none; display:flex; flex-direction:column; gap:12px; }
.vd-rules li{ display:flex; gap:12px; font-size:16px; line-height:1.4; align-items:flex-start; }
.vd-rules li span{ flex:none; width:26px; height:26px; border-radius:50%; background:rgba(232,185,74,.14); color:var(--gold); display:grid; place-items:center; font-size:13px; }
.vd-plate{ display:flex; align-items:center; flex-wrap:wrap; gap:4px 12px; padding-top:16px; border-top:1px solid var(--line); color:var(--h); }
.vd-crest{ width:28px; height:34px; flex:none; fill:var(--h); animation:vd-crest 700ms var(--ease-out) both 200ms; }
@keyframes vd-crest{ from{ opacity:0; transform:translateY(-10px) scale(.9); } to{ opacity:1; transform:none; } }
.vd-plate-house{ font-size:15px; font-weight:500; color:var(--h); opacity:.85; }
.vd-plate-name{ margin:0; font-size:26px; font-weight:600; line-height:1.2; color:var(--h); }

/* intro */
.vd-intro{ position:fixed; inset:0; z-index:60; display:grid; place-items:end center; background:rgba(13,11,8,.55); backdrop-filter:blur(6px); padding:12px; padding-bottom:calc(env(safe-area-inset-bottom) + 12px); }
@media (min-width:1024px){ .vd-intro{ place-items:center; } }
.vd-intro-card{ width:100%; max-width:460px; max-block-size:calc(100dvh - 24px - env(safe-area-inset-bottom)); overflow:auto; display:flex; flex-direction:column; gap:18px; padding:24px; border-radius:20px; background:var(--ink-2); box-shadow:0 24px 60px -20px rgba(0,0,0,.7); animation:vd-rise 420ms var(--ease-out) both; }
@keyframes vd-rise{ from{ opacity:0; transform:translateY(16px);} to{ opacity:1; transform:none;} }
.vd-intro-pitch{ margin:0; font-size:17px; line-height:1.45; color:var(--cream); }
.vd-intro-rules summary{ display:list-item; cursor:pointer; padding-block:10px; color:var(--cream); font-weight:600; }
.vd-intro-rules .vd-rules{ margin-block:4px 8px; }
.vd-intro-title{ margin:0; font-size:28px; font-weight:600; line-height:1.15; }
.vd-intro-law{ color:var(--gold); font-weight:600; }
.vd-menu .vd-plate{ padding:0; border:0; }
.vd-menu button.vd-plate{ text-align:start; border-radius:12px; padding:6px 8px; margin:-6px -8px; transition:background-color 160ms ease, transform 160ms var(--ease-out); }
button.vd-plate:hover{ background:var(--ink-3); }
button.vd-plate:active{ transform:scale(.98); }
.vd-plate-go{ flex-basis:100%; display:inline-flex; align-items:center; gap:2px; font-size:14px; color:var(--dim); }
.vd-chev{ flex:none; opacity:.7; }
[dir=rtl] .vd-chev{ transform:scaleX(-1); }
.vd-tag-btn::before{ content:""; position:absolute; inset:-7px 0; }
.vd-tag-btn{ position:relative; cursor:pointer; padding-inline-end:8px; transition:background-color 160ms ease, transform 160ms var(--ease-out); }
.vd-tag-btn:hover{ background:var(--ink-3); }
.vd-tag-btn:active{ transform:scale(.97); }

/* my court */
.vd-court-title{ margin:0 !important; font-family:var(--sans) !important; font-size:13px !important; font-weight:500 !important; color:var(--dim) !important; }
.vd-court-body{ display:flex; flex-direction:column; gap:22px; animation:vd-rise 360ms var(--ease-out) both; }
.vd-court-head{ display:flex; align-items:baseline; justify-content:space-between; gap:12px; }
.vd-court-head .vd-h{ margin:0; }
.vd-rank{ font-size:15px; color:var(--gold); }
.vd-court-game{ display:flex; flex-direction:column; gap:14px; padding-top:18px; border-top:1px solid var(--line); }
.vd-court-big{ margin:0; display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.vd-court-big > div, .vd-court-small > div{ display:flex; flex-direction:column; gap:2px; min-inline-size:0; }
.vd-court-big dt, .vd-court-small dt, .vd-court-row dt{ font-size:13px; color:var(--dim); }
.vd-court-big dd{ margin:0; display:flex; align-items:center; gap:8px; font-size:44px; line-height:1.05; color:var(--cream); letter-spacing:-.02em; }
.vd-court-crown{ width:28px; height:28px; color:var(--gold); flex:none; }
.vd-court-small{ margin:0; display:grid; grid-template-columns:1fr 1fr; gap:12px; padding-block:12px; border-block:1px solid var(--line); }
.vd-court-small > div{ flex-direction:row; align-items:baseline; justify-content:flex-start; gap:10px; }
.vd-court-small dd{ margin:0; font-size:20px; color:var(--cream); }
.vd-best{ margin:0; display:flex; align-items:center; gap:14px; }
.vd-best-img{ flex:none; width:72px; height:72px; border-radius:12px; overflow:hidden; display:grid; place-items:center; background:var(--ink-3); box-shadow:inset 0 0 0 1px var(--line); }
.vd-best-img img{ width:100%; height:100%; object-fit:cover; }
.vd-best-mark{ width:34px; height:34px; color:rgba(246,239,224,.22); }
.vd-best figcaption{ display:flex; flex-direction:column; gap:2px; }
.vd-best .vd-h{ margin:0; }
.vd-best-l{ font-size:18px; font-weight:600; line-height:1.25; overflow-wrap:anywhere; }
.vd-best-n{ font-size:28px; color:var(--gold); }
.vd-court-all, .vd-court-houses{ display:flex; flex-direction:column; }
.vd-court-row{ margin:0; display:flex; flex-wrap:wrap; justify-content:space-between; gap:12px 16px; }
.vd-court-row > div{ display:flex; flex-direction:column-reverse; justify-content:flex-end; gap:2px; min-inline-size:0; }
.vd-court-row dd{ margin:0; font-size:17px; color:var(--cream); white-space:nowrap; }
.vd-court-row dt{ font-size:12px; line-height:1.25; }
.vd-court-tally{ display:grid; grid-template-columns:1fr 1fr; gap:8px; }
.vd-court-house{ display:flex; align-items:center; justify-content:space-between; gap:8px; padding:10px 14px; border-radius:12px; background:var(--ink-3); }
.vd-court-house[data-mine]{ box-shadow:inset 0 0 0 1px color-mix(in oklab, var(--h) 60%, transparent); background:color-mix(in oklab, var(--h) 12%, var(--ink-3)); }
.vd-court-house-n{ display:flex; flex-wrap:wrap; align-items:center; gap:2px 8px; font-size:15px; min-inline-size:0; }
.vd-court-house-n i{ width:8px; height:8px; border-radius:50%; background:var(--h); flex:none; }
.vd-court-yours{ flex-basis:100%; font-size:12px; color:var(--dim); }
.vd-court-house b{ font-size:24px; font-weight:500; color:var(--cream); }
.vd-court-empty{ display:flex; flex-direction:column; align-items:flex-start; gap:14px; }
.vd-court-empty-t{ margin:0; font-size:22px; font-weight:600; color:var(--cream); }
.vd-court-empty .vd-btn{ max-width:100%; height:auto; min-height:48px; padding-block:10px; text-align:start; }
.vd-court-error{ display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; padding-top:18px; border-top:1px solid var(--line); }
.vd-court-error p{ margin:0; font-size:16px; }
.vd-court-skel{ display:flex; flex-direction:column; gap:14px; padding-top:18px; border-top:1px solid var(--line); }
.vd-skel-stat{ height:48px; width:70%; border-radius:10px; }
.vd-court-foot{ margin-top:4px; }
.vd-menu .vd-plate-name{ min-inline-size:0; overflow-wrap:anywhere; }
.vd-name-editor{ display:grid; gap:8px; font-size:15px; }
.vd-name-editor .vd-name-input{ min-block-size:44px; border:1px solid var(--line); border-radius:10px; background:var(--ink-3); padding-inline:12px; color:var(--cream); caret-color:var(--gold); font-size:16px; }
.vd-name-editor .vd-name-input[aria-invalid=true]{ border-color:#F5A8AC; }
.vd-name-editor button:disabled{ opacity:.65; }
.vd-name-error{ margin:0; color:#F5A8AC; font-size:14px; }

/* crowned takeover */
.vd-take{ position:fixed; inset:0; z-index:50; display:grid; place-items:end center; overflow:auto; animation:vd-fade 300ms ease-out both; }
.vd-take[data-stage=true]{ background:var(--ink); }
.vd-take-img{ animation:vd-swap 900ms var(--ease-out) both; }
@keyframes vd-swap{ from{ transform:scale(1.06); filter:blur(8px); } to{ transform:none; filter:none; } }
@keyframes vd-fade{ from{ opacity:0; } to{ opacity:1; } }
.vd-take-scrim{ position:absolute; inset:0; background:linear-gradient(to bottom, color-mix(in oklab, var(--h) 30%, transparent), rgba(13,11,8,.2) 30%, rgba(13,11,8,.94) 72%); }
.vd-take-in{ position:relative; width:100%; max-width:720px; display:flex; flex-direction:column; align-items:center; text-align:center; gap:12px; padding:24px 20px calc(env(safe-area-inset-bottom) + 24px); }
.vd-take-title{ margin:0; font-size:44px; font-weight:700; line-height:1; color:var(--gold); letter-spacing:-.02em; }
[dir=rtl] .vd-take-title{ letter-spacing:0; line-height:1.3; }
.vd-take-label{ margin:0; font-size:24px; font-weight:500; }
.vd-take-winner{ margin:0; font-size:clamp(40px,4vw,64px); font-weight:700; line-height:1.15; text-wrap:balance; overflow-wrap:anywhere; }
.vd-take-winner > span{ color:var(--gold); }
.vd-take-score{ display:flex; align-items:baseline; gap:12px; font-size:88px; font-weight:500; line-height:1; }
.vd-delta{ font-size:32px; color:color-mix(in oklab, var(--h) 65%, white); }
.vd-take-joke{ margin:0; font-size:17px; line-height:1.45; color:var(--dim); max-width:36ch; }
.vd-take .vd-react{ margin:0; width:100%; max-width:360px; }
.vd-take .vd-btn{ width:100%; max-width:360px; }
@media (min-width:1024px){ .vd-take-title{ font-size:112px; } .vd-take-label{ font-size:44px; } .vd-take-score{ font-size:200px; } .vd-delta{ font-size:64px; } .vd-take-joke{ font-size:30px; } .vd-take-in{ max-width:min(1100px,90vw); padding-bottom:64px; } }
/* Keep the takeover in view on shorter projectors. */
@media (min-width:1024px) and (max-height:860px){ .vd-take-title{ font-size:80px; } .vd-take-label{ font-size:34px; } .vd-take-score{ font-size:140px; } .vd-delta{ font-size:48px; } .vd-take-joke{ font-size:24px; } .vd-take-in{ padding-bottom:32px; } }
@media (min-width:1024px) and (max-height:760px){ .vd-take-title{ font-size:64px; } .vd-take-score{ font-size:112px; } }

/* buzzer */
.vd-buzzer{ position:fixed; inset:0; z-index:55; display:flex; flex-direction:column; justify-content:center; gap:24px; padding:32px 24px; background:var(--h); color:var(--cream); animation:vd-wipe 520ms var(--ease-out) both; }
.vd-buzzer[data-house=gold]{ color:var(--ink); }
.vd-buzzer[data-house=gold] .vd-buzz-mark{ color:var(--ink); --seam:var(--gold); }
.vd-buzzer[data-house=indigo] .vd-buzz-mark{ color:var(--cream); --seam:var(--indigo); }
@keyframes vd-wipe{ from{ clip-path:inset(0 0 100% 0); } to{ clip-path:inset(0 0 0 0); } }
.vd-buzz-photo{ width:min(60vw,260px); aspect-ratio:4/5; border-radius:16px; overflow:hidden; box-shadow:0 24px 50px -20px rgba(0,0,0,.55); }
.vd-buzz-photo img{ width:100%; height:100%; object-fit:cover; }
.vd-buzz-text{ display:flex; flex-direction:column; gap:12px; }
.vd-buzz-win{ margin:0; font-size:clamp(40px,8vw,120px); font-weight:700; line-height:1.02; letter-spacing:-.02em; text-wrap:balance; }
[dir=rtl] .vd-buzz-win{ letter-spacing:0; line-height:1.3; }
.vd-buzz-sub{ margin:0; font-size:18px; opacity:.85; }
.vd-buzz-tally{ margin:8px 0 0; display:flex; gap:24px; font-size:22px; }
.vd-buzz-next{ margin:0; font-size:15px; opacity:.8; }
@media (min-width:1024px){ .vd-buzzer{ flex-direction:row; align-items:center; padding:80px; gap:64px; } .vd-buzz-photo{ width:34vw; } .vd-buzz-sub{ font-size:32px; } .vd-buzz-tally{ font-size:36px; } .vd-buzz-next{ font-size:24px; } }

/* stage */
.vd-stage{ grid-template-columns:minmax(0,1.75fr) minmax(0,1fr); height:100dvh; }
.vd-stage-photo{ position:relative; overflow:hidden; isolation:isolate; }
.vd-stage-hud{ position:relative; height:100%; display:grid; grid-template-rows:auto minmax(0,1fr) auto; gap:40px; padding:40px 64px 64px; z-index:1; }
.vd-stage-hud:not(:has(.vd-band-bot)){ grid-template-rows:auto minmax(0,1fr); }
.vd-band-top{ display:flex; align-items:flex-start; justify-content:space-between; gap:40px; min-width:0; }
.vd-band-mid{ display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:40px; align-items:stretch; min-height:0; }
.vd-frame{ position:relative; min-height:0; border-radius:24px; overflow:hidden; box-shadow:0 0 0 1px rgba(246,239,224,.1), 0 24px 64px -24px rgba(0,0,0,.8); }
.vd-frame .vd-scrim{ display:none; }
.vd-band-side{ display:flex; flex-direction:column; justify-content:center; align-items:flex-start; gap:24px; min-width:0; min-height:0; }
.vd-band-side .vd-stage-label{ font-size:clamp(36px,3.2vw,56px); }
.vd-band-bot{ max-width:none !important; }
.vd-stage-law{ display:flex; flex-direction:column; gap:6px; min-width:0; }
.vd-stage-law .vd-law-meta{ font-size:22px; }
.vd-stage-law-big{ margin:0; font-size:clamp(56px,5.6vw,104px); font-weight:700; line-height:.95; letter-spacing:-.03em; text-wrap:balance; }
[dir=rtl] .vd-stage-law-big{ letter-spacing:0; line-height:1.25; }
.vd-stage-law-small{ margin:0; font-size:28px; line-height:1.3; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:var(--dim); font-family:var(--vd-ar),var(--vd-sans),sans-serif; }
.vd-clock{ position:relative; flex:none; width:136px; height:136px; display:grid; place-items:center; }
.vd-clock .vd-ring{ position:absolute; inset:0; transform:rotate(-90deg); }
[dir=rtl] .vd-clock .vd-ring{ transform:rotate(-90deg) scaleY(-1); }
.vd-clock > span{ font-size:56px; font-weight:500; }
.vd-clock[data-urgent=true] > span{ color:var(--gold); animation:vd-pulse 1s ease-out infinite; }
@keyframes vd-pulse{ 0%{ transform:scale(1.12); } 100%{ transform:scale(1); } }
.vd-stage-champ{ display:flex; align-items:flex-end; justify-content:space-between; gap:40px; }
.vd-stage-label{ margin:0; font-size:clamp(44px,4vw,72px); font-weight:600; line-height:1.05; text-wrap:balance; }
.vd-stage-label .vd-num{ color:var(--gold); }
.vd-stage-judge{ display:flex; align-items:center; gap:14px; max-width:40ch; }
.vd-stage-judge p{ margin:0; font-size:26px; line-height:1.35; color:rgba(246,239,224,.88); }
.vd-stage .vd-tag{ height:40px; font-size:22px; padding:0 16px; }
.vd-stage-verdict{ display:flex; flex-direction:column; gap:24px; position:relative; }
.vd-stage-challenger{ display:flex; flex-wrap:wrap; align-items:center; gap:8px 14px; margin:0; color:var(--cream); font-size:clamp(40px,2.6vw,52px); font-weight:600; line-height:1.15; overflow-wrap:anywhere; }
.vd-stage-challenger > bdi{ min-width:0; }
.vd-stamp{ position:absolute; top:-140px; inset-inline-end:0; margin:0; padding:8px 28px; font-size:96px; font-weight:700; line-height:1; color:var(--cream); background:var(--oxblood); border-radius:10px; transform:rotate(-6deg); animation:vd-stampin 360ms var(--ease-out) both; }
@keyframes vd-stampin{ from{ opacity:0; transform:scale(1.4) rotate(-6deg); } to{ opacity:1; transform:scale(1) rotate(-6deg); } }
.vd-floaters{ position:absolute; inset:0; pointer-events:none; overflow:hidden; z-index:2; }
.vd-float{ position:absolute; bottom:-60px; animation:vd-rise-float 2.5s var(--ease-out) forwards; }
@keyframes vd-rise-float{ 0%{ transform:translateY(0) scale(.8); opacity:0; } 15%{ opacity:1; } 100%{ transform:translateY(-60vh) scale(1.1); opacity:0; } }

.vd-tower{ display:flex; flex-direction:column; gap:28px; padding:32px; background:var(--ink-2); border-inline-start:1px solid var(--line); overflow-y:auto; min-height:0; }
.vd-tower .vd-h{ font-size:22px; }
.vd-sound{ display:inline-flex; align-items:center; gap:8px; height:44px; padding:0 14px; border-radius:999px; background:var(--ink-3); font-size:15px; color:var(--dim); }
.vd-sound[aria-pressed=true]{ color:var(--ink); background:var(--gold); }
.vd-benches{ display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.vd-bench{ display:flex; flex-direction:column; gap:4px; padding:16px 18px; border-radius:16px; background:color-mix(in oklab, var(--h) 10%, var(--ink-2)); }
.vd-bench[data-holds=true]{ background:color-mix(in oklab, var(--h) 24%, var(--ink-2)); }
.vd-bench-name{ font-size:22px; font-weight:600; color:color-mix(in oklab, var(--h) 70%, white); }
.vd-bench b{ font-size:72px; font-weight:500; line-height:1; }
.vd-bench-sub{ display:inline-flex; align-items:center; gap:6px; font-size:22px; color:var(--dim); }
.vd-bench[data-holds=true] .vd-bench-sub{ color:var(--cream); }
.vd-tower-feed{ flex:1; min-height:0; display:flex; flex-direction:column; gap:16px; }
.vd-tower-scroll{ flex:1; min-height:0; overflow-y:auto; overflow-x:hidden; scrollbar-width:none; contain:paint; padding-block:8px; mask-image:linear-gradient(to bottom, transparent 0, #000 8px, #000 calc(100% - 24px), transparent 100%); }
.vd-benches{ flex:none; position:relative; z-index:1; }
.vd-tower .vd-sound{ flex:none; padding:0 12px; }
.vd-tag[data-jester=true] i{ background:var(--dim); }
.vd-tower .vd-row{ padding:10px; }
.vd-tower .vd-row-l{ font-size:26px; }
.vd-tower .vd-row-s{ font-size:22px; }
.vd-tower .vd-row-n{ font-size:40px; }
.vd-tower .vd-mini{ font-size:22px; }
.vd-tower .vd-row [data-slot=avatar]{ width:60px; height:60px; }
.vd-hof{ list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:6px; }
.vd-hof-row{ display:grid; grid-template-columns:20px 1fr auto auto; align-items:center; gap:10px; font-size:15px; }
.vd-hof-rank{ color:var(--dim); text-align:center; }
.vd-hof-name{ min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:600; }
.vd-hof-crowns{ display:inline-flex; align-items:center; gap:4px; color:var(--gold); }
.vd-hof-best{ min-width:2ch; text-align:end; color:var(--cream); }
.vd-share{ display:inline-flex; align-items:center; justify-content:center; gap:8px; }
.vd-tower .vd-hof-wrap{ flex:none; }
.vd-tower .vd-hof{ gap:4px; }
.vd-tower .vd-hof-row{ font-size:20px; grid-template-columns:24px 1fr auto auto; }
.vd-tower .vd-hof-crowns .size-4{ width:20px; height:20px; }
.vd-join{ display:flex; gap:20px; align-items:center; padding-top:20px; border-top:1px solid var(--line); }
.vd-qr{ flex:none; width:280px; height:280px; border-radius:10px; background:var(--cream); }
.vd-join-t{ margin:0; font-size:28px; font-weight:600; }
.vd-join-url{ margin:4px 0 0; font-size:20px; color:var(--gold); overflow-wrap:anywhere; }
.vd-join-hint{ margin:6px 0 10px; font-size:22px; color:var(--dim); line-height:1.3; }
.vd-tower .vd-vote{ font-size:15px; }
@media (min-width:1024px){ .vd-void-mark{ width:240px; color:rgba(232,185,74,.07); } }
/* Side column: the record always keeps room for rows; join block never overlaps it. */
.vd-tower-feed{ min-height:96px; }
.vd-join{ flex:none; }
@media (max-width:1439px){
  .vd-join:not([data-lobby=true]){ flex-direction:column; align-items:flex-start; }
}
@media (max-height:1000px){
  .vd-tower{ gap:18px; padding:24px 28px; }
  .vd-bench{ padding:12px 16px; }
  .vd-bench b{ font-size:52px; }
  .vd-bench-name, .vd-bench-sub{ font-size:18px; }
  .vd-join{ gap:16px; padding-top:14px; }
  .vd-join-t{ font-size:22px; }
  .vd-join-url{ font-size:17px; }
  .vd-join-hint{ display:none; }
}

@media (prefers-reduced-motion: reduce){
  .vd *, .vd-sheet *, .vd *::after, .vd-sheet *::after, .vd-buzzer, .vd-intro-card, .vd-take, .vd-flash{ animation-duration:1ms !important; animation-iteration-count:1 !important; }
  .vd-flash, .vd-floaters{ display:none; }
  .vd-send::after{ width:100%; opacity:.6; animation:none !important; }
  .vd-ring-bar, .vd-judge .vd-blade{ transition:none; }
}
`;
