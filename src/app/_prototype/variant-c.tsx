"use client";
import { LocaleMenu } from "@/components/locale-menu";

// PROTOTYPE variant C: "Throne cam". Photo-first: the champion photo is the screen,
// a court-livery HUD sits on it, the Royal Judge speaks from a bottom sheet.

import {
  IBM_Plex_Sans_Arabic,
  JetBrains_Mono,
  Space_Grotesk,
} from "next/font/google";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { AnimatedList } from "@/components/ui/animated-list";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { BorderBeam } from "@/components/ui/border-beam";
import { Button } from "@/components/ui/button";
import { crownBurst } from "@/components/ui/confetti";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { type Locale, lawName } from "@/lib/i18n";
import type { Challenge, Throne } from "@/lib/supabase";
import type { VariantProps } from "./contract";

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--tc-mono",
});
const grotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--tc-sans",
});
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
  variable: "--tc-ar",
});
const FONTS = `${mono.variable} ${grotesk.variable} ${arabic.variable}`;

const GOLD = "#E8B94A";
const INDIGO = "#5B5BD6";
const ROUND_S = 45;
type House = "gold" | "indigo";
const houseColor = (h: House | null | undefined) =>
  h === "indigo" ? INDIGO : GOLD;

/* ---------- copy ---------- */
const COPY = {
  en: {
    round: "Round",
    final: "Final round",
    beat: (n: number) => `Beat ${n} to take the throne`,
    emptyLine: "Empty throne. The first real object takes it.",
    melting: "melts 1 pt/s",
    you: "You",
    house: { gold: "Gold", indigo: "Indigo" },
    houseOf: (h: string) => `House ${h}`,
    judge: "The Royal Judge",
    yours: "The throne is yours",
    needed: "needed",
    objHint: "Objects only. No people, screens or text.",
    slowHint: "One photo every 8 seconds.",
    snap: "Snap an object",
    back: "Back to the throne",
    time: "Time",
    winsRound: (h: string, n: number) => `House ${h} wins round ${n}`,
    noWinner: "Nobody held the throne",
    next: "New law, empty throne",
    introTitle: "Welcome to the court",
    rules: [
      "Snap a real object that fits the law.",
      "The Judge scores it 0-100. The champion's score melts 1 point a second.",
      "Beat it by 3 to take the throne. At the buzzer, the house on the throne wins the round.",
    ],
    yourName: "Your royal name",
    enter: "Enter the court",
    loading: "The court is assembling",
    houses: "Houses",
    verdicts: "Verdicts",
    lastRound: "Last round",
    join: "Join on your phone",
    noCases: "No cases yet. The first photo opens the session.",
    nobody: "Nobody yet",
    secs: "s",
    menu: "Court menu",
    language: "Language",
  },
  fr: {
    round: "Manche",
    final: "Manche finale",
    beat: (n: number) => `Dépasse ${n} pour prendre le trône`,
    emptyLine: "Trône vide. Le premier vrai objet le prend.",
    melting: "fond de 1 pt/s",
    you: "Toi",
    house: { gold: "Or", indigo: "Indigo" },
    houseOf: (h: string) => `Maison ${h}`,
    judge: "Le Juge royal",
    yours: "Le trône est à toi",
    needed: "requis",
    objHint: "Des objets seulement. Ni personnes, ni écrans, ni texte.",
    slowHint: "Une photo toutes les 8 secondes.",
    snap: "Photographier un objet",
    back: "Retour au trône",
    time: "Temps",
    winsRound: (h: string, n: number) => `La maison ${h} gagne la manche ${n}`,
    noWinner: "Personne n'a tenu le trône",
    next: "Nouvelle loi, trône vide",
    introTitle: "Bienvenue à la cour",
    rules: [
      "Photographie un vrai objet qui respecte la loi.",
      "Le Juge note de 0 à 100. Le score du champion fond d'un point par seconde.",
      "Dépasse-le de 3 pour prendre le trône. Au buzzer, la maison sur le trône gagne la manche.",
    ],
    yourName: "Ton nom royal",
    enter: "Entrer à la cour",
    loading: "La cour s'assemble",
    houses: "Maisons",
    verdicts: "Verdicts",
    lastRound: "Manche précédente",
    join: "Rejoins sur ton téléphone",
    noCases: "Aucune affaire. La première photo ouvre la séance.",
    nobody: "Personne encore",
    secs: "s",
    menu: "Menu de la cour",
    language: "Langue",
  },
  ar: {
    round: "الجولة",
    final: "الجولة الأخيرة",
    beat: (n: number) => `تجاوز ${n} لتأخذ العرش`,
    emptyLine: "العرش شاغر. أول شيء حقيقي يأخذه.",
    melting: "يذوب نقطة كل ثانية",
    you: "أنت",
    house: { gold: "الذهب", indigo: "النيلي" },
    houseOf: (h: string) => `بيت ${h}`,
    judge: "القاضي الملكي",
    yours: "العرش لك",
    needed: "المطلوب",
    objHint: "الأشياء فقط. لا أشخاص ولا شاشات ولا نصوص.",
    slowHint: "صورة واحدة كل 8 ثوانٍ.",
    snap: "صوّر شيئًا",
    back: "العودة إلى العرش",
    time: "انتهى الوقت",
    winsRound: (h: string, n: number) => `بيت ${h} يفوز بالجولة ${n}`,
    noWinner: "لم يجلس أحد على العرش",
    next: "قانون جديد وعرش شاغر",
    introTitle: "مرحبًا بك في المحكمة",
    rules: [
      "صوّر شيئًا حقيقيًا يناسب القانون.",
      "يمنحه القاضي درجة من 0 إلى 100. درجة البطل تذوب نقطة كل ثانية.",
      "تجاوزها بـ3 لتأخذ العرش. عند صافرة النهاية يفوز البيت الجالس على العرش.",
    ],
    yourName: "اسمك الملكي",
    enter: "ادخل المحكمة",
    loading: "المحكمة تنعقد",
    houses: "البيوت",
    verdicts: "الأحكام",
    lastRound: "الجولة السابقة",
    join: "انضم من هاتفك",
    noCases: "لا قضايا بعد. أول صورة تفتح الجلسة.",
    nobody: "لا أحد بعد",
    secs: "ث",
    menu: "قائمة المحكمة",
    language: "اللغة",
  },
} as const;
type Copy = (typeof COPY)[Locale];

/* ---------- small pieces ---------- */
/** Reduced-motion flag, read after mount so SSR and first client render match. */
function useReduced() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setR(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return r;
}

function Ring({
  value,
  size,
  stroke,
  color = "#fff",
  track = "rgba(255,255,255,.16)",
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
      className="tc-ring"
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
        className="tc-ring-bar"
      />
    </svg>
  );
}

/** The Royal Judge: a wax seal with a crown and two narrow eyes. */
function Seal({ size = 44, busy = false }: { size?: number; busy?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className="tc-seal"
      data-busy={busy}
      aria-hidden="true"
    >
      <path
        d="M24 2l3.6 3 4.6-.9 2.1 4.2 4.4 1.6-.3 4.7 3.3 3.3-1.9 4.3 1.9 4.3-3.3 3.3.3 4.7-4.4 1.6-2.1 4.2-4.6-.9L24 46l-3.6-3-4.6.9-2.1-4.2-4.4-1.6.3-4.7-3.3-3.3 1.9-4.3-1.9-4.3 3.3-3.3-.3-4.7 4.4-1.6 2.1-4.2 4.6.9z"
        fill="#F4F1EA"
      />
      <circle
        cx="24"
        cy="24"
        r="15"
        fill="none"
        stroke="#0B0B0C"
        strokeWidth="1.2"
        opacity=".35"
      />
      <path
        d="M15.5 21l2-7 4 4 2.5-5 2.5 5 4-4 2 7z"
        fill="#0B0B0C"
        strokeLinejoin="round"
      />
      <g className="tc-eyes">
        <rect x="17" y="27" width="5" height="2.2" rx="1.1" fill="#0B0B0C" />
        <rect x="26" y="27" width="5" height="2.2" rx="1.1" fill="#0B0B0C" />
      </g>
      <path
        d="M20 34.5h8"
        stroke="#0B0B0C"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Crown({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 28"
      className={`tc-crown ${className}`}
      aria-hidden="true"
    >
      <path
        pathLength={1}
        d="M3 23 L5 7 L13.5 15 L20 3 L26.5 15 L35 7 L37 23 Z"
      />
      <path pathLength={1} d="M3 26.5 H37" />
    </svg>
  );
}

function HouseChip({
  house,
  c,
  label,
}: {
  house: House;
  c: Copy;
  label?: string;
}) {
  return (
    <Badge
      className="tc-chip h-7 gap-1.5 rounded-full px-2.5 text-[13px]"
      style={{ "--h": houseColor(house) } as CSSProperties}
    >
      <span className="tc-chip-dot" aria-hidden="true" />
      {label ?? c.houseOf(c.house[house])}
    </Badge>
  );
}

function Defences({ n }: { n: number }) {
  return (
    <span className="tc-def" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <i key={i} data-on={i < n} />
      ))}
    </span>
  );
}

function LocaleSwitch({
  locale,
  setLocale,
  quiet = false,
}: {
  locale: Locale;
  setLocale: (l: Locale) => void;
  quiet?: boolean;
}) {
  return (
    <fieldset className="tc-locale" data-quiet={quiet} aria-label="Language">
      {(["en", "fr", "ar"] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={locale === l}
          onClick={() => setLocale(l)}
          lang={l}
        >
          {l === "ar" ? "ع" : l.toUpperCase()}
        </button>
      ))}
    </fieldset>
  );
}

/* ---------- the photo "sensor" ---------- */
function Sensor({
  throne,
  overlay,
  c,
}: {
  throne: Throne | null;
  overlay: string | null;
  c: Copy;
}) {
  const empty = throne && !throne.champion_name;
  return (
    <div className="tc-sensor" aria-hidden="true">
      {throne?.champion_image_url && !empty ? (
        // biome-ignore lint/performance/noImgElement: blob and storage URLs, prototype
        <img src={throne.champion_image_url} alt="" className="tc-img" />
      ) : (
        <div className="tc-void">
          {throne ? (
            <>
              <Crown className="tc-void-crown" />
              <span className="tc-void-text">{c.emptyLine}</span>
            </>
          ) : null}
        </div>
      )}
      {overlay ? (
        // biome-ignore lint/performance/noImgElement: blob URL of the new champion
        <img src={overlay} alt="" className="tc-img tc-swap" />
      ) : null}
      <div className="tc-scrim" />
    </div>
  );
}

/* ---------- main ---------- */
export function VariantC(props: VariantProps) {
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
    preview,
    intro,
    dismissIntro,
    snap,
  } = props;
  const c = COPY[locale];
  const reduced = useReduced();
  const [flash, setFlash] = useState(0);
  const [menu, setMenu] = useState(false);

  const crowned =
    phase === "result" && verdict?.kind === "verdict" && verdict.crowned;
  const crownedHouse =
    verdict?.kind === "verdict" ? verdict.house : (me?.house ?? "gold");

  // Crowned: shutter flash + confetti in the winner's house colour.
  const burstFor = useRef<string | null>(null);
  useEffect(() => {
    if (!crowned || verdict?.kind !== "verdict") return;
    const key = `${verdict.label}-${verdict.score}`;
    if (burstFor.current === key) return;
    burstFor.current = key;
    setFlash((f) => f + 1);
    crownBurst([houseColor(verdict.house), "#ffffff"]);
  }, [crowned, verdict]);

  const onSnap = () => {
    setFlash((f) => f + 1);
    snap();
  };

  const loading = throne === null;
  const empty = !!throne && !throne.champion_name;
  const needed = empty ? 1 : effective + 3;
  const finalRound = !!throne && throne.round_no % 3 === 0;
  const champHouse = (throne?.champion_house ?? null) as House | null;
  const accent = houseColor(champHouse);
  const scoreRatio =
    throne && throne.champion_score > 0 ? effective / throne.champion_score : 0;
  const timeRatio = secondsLeft === null ? 0 : secondsLeft / ROUND_S;
  const urgent = secondsLeft !== null && secondsLeft <= 10;
  const overlay = crowned ? preview : null;

  return (
    <div
      dir={rtl ? "rtl" : "ltr"}
      lang={locale}
      className={`${FONTS} tc`}
      style={{ "--accent": accent } as CSSProperties}
      data-reduced={reduced}
    >
      <style>{CSS}</style>
      {flash > 0 ? (
        <div key={flash} className="tc-flash" aria-hidden="true" />
      ) : null}

      {/* ================= PHONE ================= */}
      <main className="tc-phone lg:hidden">
        <Sensor throne={throne} overlay={overlay} c={c} />
        <div className="tc-hud">
          <header className="tc-top">
            <Logo locale={locale} className="tc-logo" />
            <button
              type="button"
              className="tc-menu-btn"
              onClick={() => setMenu(true)}
              aria-label={c.menu}
            >
              <Crown />
            </button>
          </header>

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
            <LoadingBlock c={c} />
          ) : (
            <section className="tc-champ" aria-live="polite">
              <div className="tc-champ-text">
                {crowned && verdict?.kind === "verdict" ? (
                  <>
                    <HouseChip
                      house={verdict.house}
                      c={c}
                      label={verdict.name}
                    />
                    <p className="tc-label">{verdict.label}</p>
                  </>
                ) : empty ? (
                  <p className="tc-label">{t.empty}</p>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      {champHouse ? (
                        <HouseChip
                          house={champHouse}
                          c={c}
                          label={throne?.champion_name ?? undefined}
                        />
                      ) : null}
                      <span className="tc-def-row">
                        <Defences n={throne?.defences ?? 0} />
                        <span className="tc-num">
                          {throne?.defences ?? 0} {t.defences}
                        </span>
                      </span>
                    </div>
                    <p className="tc-label">{throne?.champion_label}</p>
                    {throne?.champion_joke ? (
                      <p className="tc-joke">
                        <Seal size={20} />
                        <span>{throne.champion_joke}</span>
                      </p>
                    ) : null}
                  </>
                )}
              </div>
              <ScoreBadge
                empty={empty}
                crowned={crowned}
                verdict={verdict}
                effective={effective}
                ratio={scoreRatio}
                c={c}
                size={112}
                reduced={reduced}
              />
            </section>
          )}

          <p className="tc-beat">
            {loading ? " " : empty ? c.emptyLine : c.beat(needed)}
          </p>

          <footer className="tc-bottom">
            <div className="tc-slot tc-slot-start">
              {me ? (
                <>
                  <span className="tc-mini">{c.you}</span>
                  <HouseChip house={me.house} c={c} label={me.name} />
                </>
              ) : null}
            </div>
            <div className="tc-shutter-wrap">
              <button
                type="button"
                className="tc-shutter"
                onClick={onSnap}
                disabled={loading || phase === "judging"}
                aria-label={c.snap}
              >
                <Ring
                  value={timeRatio}
                  size={92}
                  stroke={4}
                  color={urgent ? GOLD : "#fff"}
                />
                <span className="tc-disc" />
              </button>
              <span className="tc-secs tc-num" data-urgent={urgent}>
                {secondsLeft === null ? "--" : secondsLeft}
                {c.secs}
              </span>
            </div>
            <div className="tc-slot tc-slot-end">
              {throne ? (
                <span className="tc-tally tc-num" title={c.houses}>
                  <i style={{ background: GOLD }} />
                  {throne.gold_wins}
                  <span className="opacity-50">:</span>
                  {throne.indigo_wins}
                  <i style={{ background: INDIGO }} />
                </span>
              ) : null}
            </div>
          </footer>
        </div>
      </main>

      {/* ================= DESKTOP STAGE ================= */}
      <div className="tc-stage hidden lg:grid">
        <main className="tc-stage-photo">
          <Sensor throne={throne} overlay={overlay} c={c} />
          <div className="tc-stage-hud">
            <LawBanner
              loading={loading}
              law={law}
              t={t}
              c={c}
              round={throne?.round_no ?? 0}
              finalRound={finalRound}
              big
              lawCode={throne?.law}
            />
            <div className="tc-stage-clock">
              <Ring
                value={timeRatio}
                size={132}
                stroke={6}
                color={urgent ? GOLD : "#fff"}
              />
              <span className="tc-stage-clock-n tc-num" data-urgent={urgent}>
                {secondsLeft === null ? "--" : secondsLeft}
              </span>
            </div>
            <div className="flex-1" />
            {loading ? (
              <LoadingBlock c={c} />
            ) : (
              <section className="tc-stage-champ" aria-live="polite">
                <div className="tc-champ-text">
                  {empty ? (
                    <p className="tc-label tc-label-xl">{t.empty}</p>
                  ) : crowned && verdict?.kind === "verdict" ? (
                    <>
                      <HouseChip
                        house={verdict.house}
                        c={c}
                        label={verdict.name}
                      />
                      <p className="tc-label tc-label-xl">{verdict.label}</p>
                      <p className="tc-joke tc-joke-xl">
                        <Seal size={28} />
                        <span>{verdict.joke}</span>
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-3">
                        {champHouse ? (
                          <HouseChip
                            house={champHouse}
                            c={c}
                            label={throne?.champion_name ?? undefined}
                          />
                        ) : null}
                        <span className="tc-def-row">
                          <Defences n={throne?.defences ?? 0} />
                          <span className="tc-num">
                            {throne?.defences ?? 0} {t.defences}
                          </span>
                        </span>
                      </div>
                      <p className="tc-label tc-label-xl">
                        {throne?.champion_label}
                      </p>
                      {throne?.champion_joke ? (
                        <p className="tc-joke tc-joke-xl">
                          <Seal size={28} />
                          <span>{throne.champion_joke}</span>
                        </p>
                      ) : null}
                    </>
                  )}
                  <p className="tc-beat tc-beat-xl">
                    {empty ? c.emptyLine : c.beat(needed)}
                  </p>
                </div>
                <ScoreBadge
                  empty={empty}
                  crowned={crowned}
                  verdict={verdict}
                  effective={effective}
                  ratio={scoreRatio}
                  c={c}
                  size={260}
                  reduced={reduced}
                  big
                />
              </section>
            )}
          </div>
        </main>
        <Tower {...props} c={c} onSnap={onSnap} />
      </div>

      {/* ================= JUDGE SHEET ================= */}
      <JudgeSheet
        {...props}
        c={c}
        needed={needed}
        onSnap={onSnap}
        crownedHouse={crownedHouse}
        reduced={reduced}
      />

      {buzzer && throne ? <Buzzer throne={throne} c={c} /> : null}
      {intro ? (
        <Intro
          c={c}
          me={me}
          law={law}
          t={t}
          onEnter={dismissIntro}
          locale={locale}
          setLocale={setLocale}
        />
      ) : null}
      <CourtMenu
        open={menu}
        onOpenChange={setMenu}
        c={c}
        t={t}
        me={me}
        locale={locale}
        setLocale={setLocale}
        rtl={rtl}
        law={law}
      />
    </div>
  );
}

/* ---------- law banner ---------- */
function LawBanner({
  loading,
  law,
  t,
  c,
  round,
  finalRound,
  big = false,
  lawCode,
}: {
  lawCode?: string;
  loading: boolean;
  law: string;
  t: VariantProps["t"];
  c: Copy;
  round: number;
  finalRound: boolean;
  big?: boolean;
}) {
  return (
    <div className="tc-law" data-big={big} data-final={finalRound}>
      {loading ? (
        <span className="tc-skel tc-skel-law" />
      ) : (
        <>
          {big && lawCode ? (
            <div className="tc-law-bi">
              <h1 className="tc-law-text" lang="ar" dir="rtl">
                {lawName(lawCode, "ar")}{" "}
                <span className="tc-law-wins">يفوز</span>
              </h1>
              <p className="tc-law-fr" lang="fr" dir="ltr">
                {lawName(lawCode, "fr")} gagne
              </p>
            </div>
          ) : (
            <h1 className="tc-law-text">
              {law} <span className="tc-law-wins">{t.wins}</span>
            </h1>
          )}
          <span className="tc-law-meta tc-num">
            {finalRound ? c.final : `${c.round} ${round}`}
            <span className="tc-pips" aria-hidden="true">
              {[1, 2, 3].map((i) => (
                <i key={i} data-on={i <= ((round - 1) % 3) + 1} />
              ))}
            </span>
          </span>
        </>
      )}
    </div>
  );
}

function LoadingBlock({ c }: { c: Copy }) {
  return (
    <section className="tc-loading" aria-live="polite">
      <Seal size={56} busy />
      <p className="tc-label">{c.loading}</p>
      <span className="tc-skel tc-skel-line" />
      <span className="tc-skel tc-skel-line w-2/3" />
    </section>
  );
}

/* ---------- melting score ---------- */
function ScoreBadge({
  empty,
  crowned,
  verdict,
  effective,
  ratio,
  c,
  size,
  reduced,
  big = false,
}: {
  empty: boolean;
  crowned: boolean;
  verdict: VariantProps["verdict"];
  effective: number;
  ratio: number;
  c: Copy;
  size: number;
  reduced: boolean;
  big?: boolean;
}) {
  const v = crowned && verdict?.kind === "verdict" ? verdict : null;
  return (
    <div className="tc-score" data-big={big} style={{ width: size }}>
      <div className="tc-score-ring" style={{ width: size, height: size }}>
        <Ring
          value={v ? 1 : empty ? 0 : ratio}
          size={size}
          stroke={big ? 8 : 4}
          color={v ? houseColor(v.house) : "#fff"}
        />
        <span className="tc-score-n tc-num">
          {v ? (
            <>
              <Crown className="tc-crown-draw" />
              {reduced ? (
                v.score
              ) : (
                <NumberTicker value={v.score} startValue={v.championScore} />
              )}
            </>
          ) : empty ? (
            "–"
          ) : (
            effective
          )}
        </span>
      </div>
      <span className="tc-mini tc-score-cap">
        {v ? c.yours : empty ? "\u00a0" : c.melting}
      </span>
    </div>
  );
}

/* ---------- desktop tower ---------- */
function Tower(props: VariantProps & { c: Copy; onSnap: () => void }) {
  const { throne, feed, rounds, c, locale, t, onSnap } = props;
  const g = throne?.gold_wins ?? 0;
  const ind = throne?.indigo_wins ?? 0;
  const share = g + ind === 0 ? 50 : (g / (g + ind)) * 100;
  const last = rounds[0];
  const [host, setHost] = useState("");
  useEffect(() => setHost(window.location.host), []);
  const ordered = [...feed].reverse();

  return (
    <aside className="tc-tower">
      <header className="flex items-center justify-between gap-3">
        <Logo locale={locale} className="tc-logo" />
      </header>

      <section>
        <h2 className="tc-h">{c.houses}</h2>
        <div className="tc-tug-names">
          <span>
            <i style={{ background: GOLD }} />
            {c.house.gold}
            <b className="tc-num">{g}</b>
          </span>
          <span>
            <b className="tc-num">{ind}</b>
            {c.house.indigo}
            <i style={{ background: INDIGO }} />
          </span>
        </div>
        <Progress value={share} className="tc-tug" aria-label={c.houses} />
      </section>

      {last ? (
        <section>
          <h2 className="tc-h">{c.lastRound}</h2>
          <div className="tc-last">
            <span className="tc-num tc-mini">
              {c.round} {last.round_no}
            </span>
            {last.winner_house ? (
              <HouseChip
                house={last.winner_house}
                c={c}
                label={last.winner_name ?? c.house[last.winner_house]}
              />
            ) : (
              <span className="tc-mini">{c.noWinner}</span>
            )}
            {last.winner_label ? (
              <span className="tc-last-label">
                {last.winner_label}
                <b className="tc-num">{last.winner_score}</b>
              </span>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="tc-feed-wrap">
        <h2 className="tc-h">{c.verdicts}</h2>
        {feed.length === 0 ? (
          <p className="tc-mini">{throne ? c.noCases : c.loading}</p>
        ) : (
          <AnimatedList delay={260} className="tc-feed">
            {ordered.map((f) => (
              <FeedRow key={f.id} f={f} c={c} />
            ))}
          </AnimatedList>
        )}
      </section>

      <section className="tc-join">
        <div className="tc-qr" aria-hidden="true">
          <Crown />
        </div>
        <div className="min-w-0">
          <p className="tc-join-t">{c.join}</p>
          <p className="tc-join-url tc-num" dir="ltr" translate="no">
            {host || "…"}
          </p>
          <Button
            variant="outline"
            className="tc-btn-ghost mt-2 h-11"
            onClick={onSnap}
            disabled={!throne}
          >
            {t.beatIt}
          </Button>
        </div>
      </section>
    </aside>
  );
}

function FeedRow({ f, c }: { f: Challenge; c: Copy }) {
  const h = (f.house ?? "gold") as House;
  return (
    <div className="tc-row" data-crowned={f.crowned}>
      <Avatar className="tc-av size-11 rounded-md after:rounded-md">
        {f.image_url ? (
          <AvatarImage src={f.image_url} alt="" className="rounded-md" />
        ) : null}
        <AvatarFallback
          className="rounded-md text-[15px] font-medium"
          style={{
            background: houseColor(h),
            color: h === "gold" ? "#0B0B0C" : "#fff",
          }}
        >
          {f.label.slice(0, 1)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="tc-row-l">
          {f.crowned ? <Crown className="tc-row-crown" /> : null}
          <span className="truncate">{f.label}</span>
        </p>
        <p className="tc-row-s">
          {f.name ?? c.houseOf(c.house[h])} · {f.joke}
        </p>
      </div>
      <b className="tc-row-n tc-num">{f.score}</b>
    </div>
  );
}

/* ---------- the Judge speaks ---------- */
function quote(text: string, locale: Locale) {
  const [o, c] =
    locale === "ar" ? ["«", "»"] : locale === "fr" ? ["« ", " »"] : ["“", "”"];
  return (
    <>
      {o}
      <bdi>{text}</bdi>
      {c}
    </>
  );
}

function JudgeSheet(
  props: VariantProps & {
    c: Copy;
    needed: number;
    onSnap: () => void;
    crownedHouse: House;
    reduced: boolean;
  },
) {
  const { phase, verdict, preview, t, c, reset, onSnap, rtl, locale, reduced } =
    props;
  const open = phase === "judging" || phase === "result";
  const v = verdict;
  const crowned = v?.kind === "verdict" && v.crowned;
  const kicker =
    phase === "judging"
      ? t.judging
      : !v
        ? ""
        : v.kind === "verdict"
          ? v.crowned
            ? t.crowned
            : t.notEnough
          : v.kind === "rejected"
            ? t.rejected
            : v.kind === "recess"
              ? t.recess
              : t.slow;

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
        className={`${FONTS} tc-sheet`}
        data-kind={phase === "judging" ? "judging" : (v?.kind ?? "none")}
        data-crowned={crowned}
      >
        <div className="tc-sheet-in">
          {crowned && !reduced ? (
            <BorderBeam
              size={120}
              duration={4}
              colorFrom={houseColor(props.crownedHouse)}
              colorTo="#ffffff"
              borderWidth={2}
            />
          ) : null}
          <div className="tc-sheet-head">
            <Seal size={44} busy={phase === "judging"} />
            <div className="min-w-0">
              <DrawerTitle className="tc-sheet-who">{c.judge}</DrawerTitle>
              <p className="tc-sheet-kicker" data-crowned={crowned}>
                {kicker}
              </p>
            </div>
          </div>

          <div className="tc-sheet-body">
            {preview ? (
              <div className="tc-thumb" data-judging={phase === "judging"}>
                {/* biome-ignore lint/performance/noImgElement: blob URL */}
                <img src={preview} alt="" />
                {phase === "judging" ? <span className="tc-scan" /> : null}
              </div>
            ) : null}

            <div className="min-w-0 flex-1">
              {phase === "judging" ? (
                <DrawerDescription className="tc-say">
                  <span className="tc-dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                </DrawerDescription>
              ) : v?.kind === "verdict" ? (
                <>
                  <p className="tc-sheet-label">{v.label}</p>
                  <div className="tc-vs tc-num">
                    <span
                      className="tc-vs-n"
                      style={{
                        color: v.crowned ? houseColor(v.house) : "#fff",
                      }}
                    >
                      {reduced ? (
                        v.score
                      ) : (
                        <NumberTicker value={v.score} startValue={0} />
                      )}
                    </span>
                    <span className="tc-vs-of">
                      / {v.championScore + 3} {c.needed}
                    </span>
                  </div>
                  {!v.crowned ? (
                    <Progress
                      value={Math.min(
                        100,
                        (v.score / (v.championScore + 3)) * 100,
                      )}
                      className="tc-short-bar"
                      aria-label={c.needed}
                    />
                  ) : null}
                  <DrawerDescription className="tc-say">
                    {quote(v.joke, locale)}
                  </DrawerDescription>
                </>
              ) : v?.kind === "rejected" ? (
                <>
                  <p className="tc-sheet-label tc-objection">{t.rejected}</p>
                  <DrawerDescription className="tc-say">
                    {quote(v.joke, locale)}
                  </DrawerDescription>
                  <p className="tc-mini mt-1">{c.objHint}</p>
                </>
              ) : v?.kind === "recess" ? (
                <DrawerDescription className="tc-say">
                  {t.recess}
                </DrawerDescription>
              ) : v?.kind === "slow" ? (
                <>
                  <DrawerDescription className="tc-say">
                    {t.slow}
                  </DrawerDescription>
                  <p className="tc-mini mt-1">{c.slowHint}</p>
                </>
              ) : null}
            </div>
          </div>

          {phase === "result" ? (
            <div className="tc-sheet-actions">
              {crowned ? (
                <Button className="tc-btn h-12 flex-1" onClick={reset}>
                  {c.back}
                </Button>
              ) : (
                <>
                  <Button className="tc-btn h-12 flex-1" onClick={onSnap}>
                    {t.again}
                  </Button>
                  <Button
                    variant="outline"
                    className="tc-btn-ghost h-12"
                    onClick={reset}
                  >
                    {c.back}
                  </Button>
                </>
              )}
            </div>
          ) : null}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

/* ---------- buzzer ---------- */
function Buzzer({ throne, c }: { throne: Throne; c: Copy }) {
  const h = throne.champion_house as House | null;
  return (
    <div
      className="tc-buzzer"
      data-house={h ?? "none"}
      role="alert"
      style={{ "--h": h ? houseColor(h) : "#1a1a1c" } as CSSProperties}
    >
      <p className="tc-buzz-time">{c.time}</p>
      {h ? <Crown className="tc-buzz-crown" /> : null}
      <p className="tc-buzz-win">
        {h ? c.winsRound(c.house[h], throne.round_no) : c.noWinner}
      </p>
      {h && throne.champion_name ? (
        <p className="tc-buzz-sub">
          {throne.champion_name} · {throne.champion_label}
        </p>
      ) : null}
      <p className="tc-buzz-tally tc-num">
        <span>
          {c.house.gold} {throne.gold_wins}
        </span>
        <span>
          {throne.indigo_wins} {c.house.indigo}
        </span>
      </p>
      <p className="tc-buzz-next">{c.next}</p>
    </div>
  );
}

/* ---------- intro ---------- */
function Intro({
  c,
  me,
  law,
  t,
  onEnter,
  locale,
  setLocale,
}: {
  c: Copy;
  me: VariantProps["me"];
  law: string;
  t: VariantProps["t"];
  onEnter: () => void;
  locale: Locale;
  setLocale: (l: Locale) => void;
}) {
  return (
    <div
      className="tc-intro"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tc-intro-t"
    >
      <div className="tc-intro-card">
        <div className="flex items-center gap-3">
          <Seal size={48} />
          <h2 id="tc-intro-t" className="tc-intro-title">
            {c.introTitle}
          </h2>
        </div>
        {law ? (
          <p className="tc-intro-law">
            {t.law}: <b>{law}</b>
          </p>
        ) : null}
        <ol className="tc-rules">
          {c.rules.map((r, i) => (
            <li key={r}>
              <span className="tc-num">{i + 1}</span>
              {r}
            </li>
          ))}
        </ol>
        {me ? (
          <div
            className="tc-reveal"
            style={{ "--h": houseColor(me.house) } as CSSProperties}
          >
            <svg className="tc-crest" viewBox="0 0 32 38" aria-hidden="true">
              <path d="M2 2h28v17c0 9-6.5 14.5-14 17C8.5 33.5 2 28 2 19Z" />
            </svg>
            <span className="tc-mini">{c.yourName}</span>
            <p className="tc-reveal-name">{me.name}</p>
            <span className="tc-reveal-house">{c.house[me.house]}</span>
          </div>
        ) : null}
        <div className="flex items-center gap-3">
          <Button className="tc-btn h-12 flex-1" onClick={onEnter}>
            {c.enter}
          </Button>
          <LocaleMenu locale={locale} setLocale={setLocale} />
        </div>
      </div>
    </div>
  );
}

/* ---------- court menu (language, rules recap, your name) ---------- */
function CourtMenu({
  open,
  onOpenChange,
  c,
  t,
  me,
  locale,
  setLocale,
  rtl,
  law,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  c: Copy;
  t: VariantProps["t"];
  me: VariantProps["me"];
  locale: Locale;
  setLocale: (l: Locale) => void;
  rtl: boolean;
  law: string;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        dir={rtl ? "rtl" : "ltr"}
        lang={locale}
        className={`${FONTS} tc-sheet tc-menu`}
      >
        <SheetTitle className="tc-sheet-who">{c.menu}</SheetTitle>
        {me ? (
          <div
            className="tc-reveal"
            style={{ "--h": houseColor(me.house) } as CSSProperties}
          >
            <svg className="tc-crest" viewBox="0 0 32 38" aria-hidden="true">
              <path d="M2 2h28v17c0 9-6.5 14.5-14 17C8.5 33.5 2 28 2 19Z" />
            </svg>
            <span className="tc-mini">{c.yourName}</span>
            <p className="tc-reveal-name">{me.name}</p>
            <span className="tc-reveal-house">{c.house[me.house]}</span>
          </div>
        ) : null}
        <SheetDescription className="tc-mini">
          {law ? `${t.law}: ${law}` : c.loading}
        </SheetDescription>
        <ol className="tc-rules">
          {c.rules.map((r, i) => (
            <li key={r}>
              <span className="tc-num">{i + 1}</span>
              {r}
            </li>
          ))}
        </ol>
        <div className="flex items-center justify-between gap-3">
          <span className="tc-mini">{c.language}</span>
          <LocaleMenu locale={locale} setLocale={setLocale} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ---------- styles (scoped to .tc / .tc-sheet) ---------- */
const CSS = `
.tc, .tc-sheet{
  --ink:#0B0B0C; --ink-2:#141416; --ink-3:#1E1E21; --line:rgba(255,255,255,.1);
  --gold:${GOLD}; --indigo:${INDIGO}; --dim:rgba(255,255,255,.66);
  --ease-out:cubic-bezier(0.23,1,0.32,1);
  --mono:var(--tc-mono),var(--tc-ar),ui-monospace,monospace;
  --sans:var(--tc-sans),var(--tc-ar),system-ui,sans-serif;
  font-family:var(--sans); color:#fff; color-scheme:dark; -webkit-tap-highlight-color:transparent;
}
.tc[dir=rtl], .tc-sheet[dir=rtl]{ --sans:var(--tc-ar),var(--tc-sans),system-ui,sans-serif; }
.tc{ min-height:100dvh; background:var(--ink); }
.tc-num{ font-family:var(--mono); font-variant-numeric:tabular-nums; }
.tc-mini{ font-size:13px; color:var(--dim); }
.tc-logo{ font-size:15px; font-weight:600 !important; letter-spacing:-.01em; }
[dir=rtl] .tc-logo{ letter-spacing:0; }

/* phone frame */
.tc-phone{ position:relative; height:100dvh; overflow:hidden; isolation:isolate; }
.tc-sensor{ position:absolute; inset:0; overflow:hidden; background:var(--ink); }
.tc-img{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
.tc-swap{ animation:tc-swap 700ms var(--ease-out) both 120ms; }
@keyframes tc-swap{ from{ opacity:0; transform:scale(1.04); filter:blur(6px);} to{ opacity:1; transform:none; filter:none;} }
.tc-void{ position:absolute; inset:0; display:grid; place-content:center; justify-items:center; gap:16px; padding:32px; text-align:center;
  background:repeating-linear-gradient(135deg, #111113 0 14px, #0d0d0f 14px 28px); }
.tc-void-crown{ width:120px; height:auto; color:rgba(255,255,255,.22); }
.tc-void-text{ display:none; }
.tc-scrim{ position:absolute; inset:0; background:linear-gradient(to bottom, rgba(0,0,0,.72) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 42%, rgba(0,0,0,.9) 100%); }
.tc-hud{ position:absolute; inset:0; display:flex; flex-direction:column;
  padding:calc(env(safe-area-inset-top) + 12px) 16px calc(env(safe-area-inset-bottom) + 64px); }
.tc-top{ display:flex; align-items:center; justify-content:space-between; gap:12px; min-height:44px; }

/* locale */
.tc-locale{ display:inline-flex; border-radius:999px; background:rgba(0,0,0,.45); border:1px solid var(--line); padding:2px; }
.tc-locale button{ min-width:44px; height:40px; border-radius:999px; font-family:var(--mono); font-size:13px; color:var(--dim); transition:background-color 160ms ease, color 160ms ease; }
.tc-locale button[aria-pressed=true]{ background:#fff; color:var(--ink); }
.tc-locale button[lang=ar]{ font-family:var(--tc-ar); font-size:15px; }

.tc-locale[data-quiet=true]{ background:transparent; border-color:transparent; }
.tc-locale[data-quiet=true] button[aria-pressed=true]{ background:rgba(255,255,255,.14); color:#fff; }
.tc-menu-btn{ width:44px; height:44px; border-radius:50%; display:grid; place-items:center; background:rgba(0,0,0,.45); border:1px solid var(--line); color:#fff; transition:transform 160ms var(--ease-out); }
.tc-menu-btn:active{ transform:scale(.95); }
.tc-menu-btn svg{ width:22px; }
.tc-menu{ padding:20px 20px calc(env(safe-area-inset-bottom) + 20px); gap:16px !important; border-radius:20px 20px 0 0; }
@media (min-width:1024px){ .tc-menu{ max-width:520px; margin-inline:auto; } }
.tc-law-bi{ display:flex; flex-direction:column; gap:2px; }
.tc-law-bi .tc-law-text{ font-family:var(--tc-ar),var(--tc-sans),sans-serif; letter-spacing:0; line-height:1.3; }
.tc-law-fr{ margin:0; font-size:clamp(20px,1.8vw,28px); color:var(--dim); font-family:var(--tc-sans),sans-serif; }

/* law banner */
.tc-law{ margin-top:10px; display:flex; align-items:center; justify-content:space-between; gap:12px;
  padding:8px 14px; background:rgba(11,11,12,.72); border-block:1px solid var(--accent); backdrop-filter:blur(6px); }
.tc-law[data-big=true]{ margin:0; padding:16px 28px; border-block-width:2px; }
.tc-law-text{ margin:0; font-size:24px; font-weight:600; line-height:1.1; letter-spacing:-.01em; text-wrap:balance; }
.tc-law[data-big=true] .tc-law-text{ font-size:clamp(44px,4.4vw,72px); }
[dir=rtl] .tc-law-text{ letter-spacing:0; line-height:1.35; }
.tc-law-wins{ font-weight:400; color:var(--dim); }
.tc-law-meta{ display:inline-flex; align-items:center; gap:8px; font-size:13px; color:var(--dim); white-space:nowrap; }
.tc-law[data-big=true] .tc-law-meta{ font-size:16px; }
.tc-law[data-final=true] .tc-law-meta{ color:#fff; }
.tc-pips{ display:inline-flex; gap:3px; }
.tc-pips i{ width:6px; height:6px; border-radius:50%; background:rgba(255,255,255,.25); }
.tc-pips i[data-on=true]{ background:#fff; }

/* champion */
.tc-champ{ display:flex; align-items:flex-end; justify-content:space-between; gap:12px; }
.tc-champ-text{ display:flex; flex-direction:column; gap:8px; min-width:0; }
.tc-label{ margin:0; font-size:26px; font-weight:500; line-height:1.15; text-wrap:balance; }
.tc-label-xl{ font-size:clamp(40px,3.6vw,60px); }
.tc-joke{ margin:0; display:flex; align-items:flex-start; gap:8px; font-size:15px; line-height:1.4; color:rgba(255,255,255,.84); text-wrap:pretty; max-width:34ch; }
.tc-joke svg{ flex:none; margin-top:1px; }
.tc-joke-xl{ font-size:22px; max-width:40ch; gap:12px; }
.tc-def-row{ display:inline-flex; align-items:center; gap:6px; font-size:13px; color:var(--dim); }
.tc-def{ display:inline-flex; gap:3px; }
.tc-def i{ width:10px; height:3px; background:rgba(255,255,255,.25); }
.tc-def i[data-on=true]{ background:#fff; }
.tc-chip{ background:rgba(11,11,12,.7); color:#fff; border:1px solid var(--h); }
.tc-chip-dot{ width:8px; height:8px; border-radius:50%; background:var(--h); }

/* score */
.tc-score{ display:flex; flex-direction:column; align-items:center; gap:4px; flex:none; }
.tc-score-ring{ position:relative; display:grid; place-items:center; }
.tc-score-ring .tc-ring{ position:absolute; inset:0; transform:rotate(-90deg); }
[dir=rtl] .tc-score-ring .tc-ring{ transform:rotate(-90deg) scaleY(-1); }
.tc-ring-bar{ transition:stroke-dashoffset 900ms linear, stroke 300ms ease; }
.tc-score-n{ position:relative; display:flex; flex-direction:column; align-items:center; font-size:44px; font-weight:500; line-height:1; letter-spacing:-.03em; }
.tc-score[data-big=true] .tc-score-n{ font-size:112px; }
.tc-score-cap{ text-align:center; }
.tc-score[data-big=true] .tc-score-cap{ font-size:16px; }
.tc-crown{ fill:none; stroke:currentColor; stroke-width:1.6; stroke-linejoin:round; }
.tc-crown-draw{ width:28px; color:var(--gold); margin-bottom:2px; }
.tc-score[data-big=true] .tc-crown-draw{ width:64px; }
.tc-crown-draw path{ stroke-dasharray:1; stroke-dashoffset:1; animation:tc-draw 700ms var(--ease-out) forwards 200ms; }
@keyframes tc-draw{ to{ stroke-dashoffset:0; } }

.tc-beat{ margin:14px 0 0; text-align:center; font-size:15px; font-weight:500; }
.tc-beat-xl{ text-align:start; font-size:22px; margin-top:8px; color:#fff; }

/* bottom / shutter */
.tc-bottom{ margin-top:10px; display:grid; grid-template-columns:1fr auto 1fr; align-items:center; gap:8px; }
.tc-slot{ display:flex; flex-direction:column; gap:4px; min-width:0; }
.tc-slot-start{ align-items:flex-start; }
.tc-slot-end{ align-items:flex-end; }
.tc-shutter-wrap{ display:flex; flex-direction:column; align-items:center; gap:4px; }
.tc-shutter{ position:relative; width:92px; height:92px; display:grid; place-items:center; border-radius:50%; transition:transform 160ms var(--ease-out); }
.tc-shutter .tc-ring{ position:absolute; inset:0; transform:rotate(-90deg); }
[dir=rtl] .tc-shutter .tc-ring{ transform:rotate(-90deg) scaleY(-1); }
.tc-shutter:active:not(:disabled){ transform:scale(.95); }
.tc-shutter:disabled{ opacity:.5; }
.tc-shutter:focus-visible{ outline:2px solid #fff; outline-offset:4px; }
.tc-disc{ width:70px; height:70px; border-radius:50%; background:#fff; box-shadow:inset 0 0 0 3px var(--ink); }
.tc-secs{ font-size:13px; color:var(--dim); }
.tc-secs[data-urgent=true]{ color:var(--gold); }
.tc-tally{ display:inline-flex; align-items:center; gap:6px; font-size:15px; height:28px; padding:0 10px; border-radius:999px; background:rgba(11,11,12,.7); border:1px solid var(--line); }
.tc-tally i{ width:8px; height:8px; border-radius:50%; }

/* loading */
.tc-loading{ display:flex; flex-direction:column; align-items:flex-start; gap:12px; }
.tc-skel{ display:block; height:12px; border-radius:6px; background:rgba(255,255,255,.1); }
.tc-skel-law{ height:22px; width:55%; }
.tc-skel-line{ width:100%; }

/* flash */
.tc-flash{ position:fixed; inset:0; z-index:60; background:#fff; pointer-events:none; animation:tc-flash 420ms ease-out forwards; }
@keyframes tc-flash{ from{ opacity:.9; } to{ opacity:0; } }

/* seal */
.tc-seal[data-busy=true]{ animation:tc-spin 6s linear infinite; }
.tc-seal[data-busy=true] .tc-eyes{ animation:tc-look 1.6s var(--ease-out) infinite; }
@keyframes tc-spin{ to{ transform:rotate(360deg); } }
@keyframes tc-look{ 0%,100%{ transform:translateX(-2px);} 50%{ transform:translateX(2px);} }

/* stage (desktop) */
.tc-stage{ grid-template-columns:2fr 1fr; height:100dvh; }
.tc-stage-photo{ position:relative; overflow:hidden; isolation:isolate; }
.tc-stage-hud{ position:absolute; inset:0; display:flex; flex-direction:column; padding:32px 40px 72px; }
.tc-stage-clock{ position:absolute; top:236px; inset-inline-end:40px; width:132px; height:132px; display:grid; place-items:center; }
.tc-stage-clock .tc-ring{ position:absolute; inset:0; transform:rotate(-90deg); }
[dir=rtl] .tc-stage-clock .tc-ring{ transform:rotate(-90deg) scaleY(-1); }
.tc-stage-clock-n{ font-size:48px; font-weight:500; }
.tc-stage-clock-n[data-urgent=true]{ color:var(--gold); }
.tc-stage-champ{ display:flex; align-items:flex-end; justify-content:space-between; gap:32px; }
.tc-void-text{ font-size:20px; color:var(--dim); }
@media (min-width:1024px){ .tc-void-text{ display:block; } .tc-void-crown{ width:200px; } }

/* tower */
.tc-tower{ display:flex; flex-direction:column; gap:28px; padding:28px; background:var(--ink-2); border-inline-start:1px solid var(--line); overflow:hidden; min-height:0; }
.tc-h{ margin:0 0 10px; font-size:13px; font-weight:500; color:var(--dim); }
.tc-tug-names{ display:flex; justify-content:space-between; font-size:17px; margin-bottom:8px; }
.tc-tug-names span{ display:inline-flex; align-items:center; gap:8px; }
.tc-tug-names i{ width:10px; height:10px; border-radius:50%; }
.tc-tug-names b{ font-size:28px; font-weight:500; }
.tc-tug [data-slot=progress-track]{ height:14px; border-radius:999px; background:var(--indigo); }
.tc-tug [data-slot=progress-indicator]{ background:var(--gold); transition:width 600ms var(--ease-out); }
.tc-last{ display:flex; align-items:center; flex-wrap:wrap; gap:10px; }
.tc-last-label{ display:inline-flex; gap:8px; font-size:15px; }
.tc-feed-wrap{ flex:1; min-height:0; overflow:hidden; mask-image:linear-gradient(to bottom, #000 80%, transparent); }
.tc-feed{ gap:8px !important; align-items:stretch !important; }
.tc-row{ display:flex; align-items:center; gap:12px; padding:8px; border-radius:10px; background:var(--ink-3); }
.tc-row[data-crowned=true]{ box-shadow:inset 0 0 0 1px rgba(232,185,74,.45); }
.tc-row-l{ margin:0; display:flex; align-items:center; gap:6px; font-size:15px; font-weight:500; min-width:0; }
.tc-row-crown{ width:16px; flex:none; color:var(--gold); }
.tc-row-s{ margin:0; font-size:13px; color:var(--dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.tc-row-n{ font-size:24px; font-weight:500; min-width:2.5ch; text-align:end; }
.tc-join{ display:flex; gap:16px; align-items:center; padding-top:20px; border-top:1px solid var(--line); }
.tc-qr{ flex:none; width:96px; height:96px; border-radius:8px; background:#fff; color:var(--ink); display:grid; place-items:center; }
.tc-qr svg{ width:40px; }
.tc-join-t{ margin:0; font-size:15px; font-weight:500; }
.tc-join-url{ margin:2px 0 0; font-size:15px; color:var(--dim); }

/* buttons */
.tc-btn, .tc-sheet .tc-btn{ background:#fff; color:var(--ink); border-radius:999px; font-size:16px; padding-inline:20px; }
.tc-btn:hover{ background:#e9e9e9; }
.tc-btn-ghost{ background:transparent !important; color:#fff !important; border-color:rgba(255,255,255,.3) !important; border-radius:999px; font-size:15px; padding-inline:18px; }

/* sheet: keep the new champion photo visible behind the Judge */
[data-slot=drawer-overlay]:has(~ [data-slot=drawer-viewport] .tc-sheet), body:has(.tc) [data-slot=drawer-overlay]{ backdrop-filter:none !important; background:rgba(0,0,0,.3) !important; }
/* sheet */
.tc-sheet{ background:var(--ink-2) !important; color:#fff !important; border-color:var(--line) !important; --drawer-bleed-background:var(--ink-2); }
@media (min-width:1024px){ .tc-sheet{ max-width:620px; margin-inline:auto !important; inset-inline:0; } }
.tc-sheet-in{ position:relative; display:flex; flex-direction:column; gap:16px; padding:20px 20px calc(env(safe-area-inset-bottom) + 20px); overflow:hidden; border-radius:inherit; }
.tc-sheet-head{ display:flex; align-items:center; gap:12px; }
.tc-sheet-who{ font-family:var(--sans) !important; font-size:15px !important; color:var(--dim) !important; font-weight:500 !important; }
.tc-sheet-kicker{ margin:0; font-size:22px; font-weight:600; line-height:1.2; }
.tc-sheet-kicker[data-crowned=true]{ color:var(--gold); }
.tc-sheet[data-kind=rejected] .tc-sheet-kicker{ color:#fff; }
.tc-sheet-body{ display:flex; gap:16px; align-items:flex-start; }
.tc-thumb{ position:relative; flex:none; width:104px; height:130px; border-radius:10px; overflow:hidden; background:var(--ink-3); }
.tc-thumb img{ width:100%; height:100%; object-fit:cover; }
.tc-sheet[data-kind=rejected] .tc-thumb img{ filter:grayscale(1) brightness(.6); }
.tc-scan{ position:absolute; inset-inline:0; top:0; height:2px; background:#fff; box-shadow:0 0 0 1px rgba(255,255,255,.2); animation:tc-scan 1.4s ease-in-out infinite alternate; }
@keyframes tc-scan{ to{ transform:translateY(128px); } }
.tc-sheet-label{ margin:0; font-size:24px; font-weight:500; line-height:1.2; }
.tc-objection{ font-size:34px; font-weight:600; }
.tc-vs{ display:flex; align-items:baseline; gap:10px; margin-top:6px; }
.tc-vs-n{ font-size:64px; font-weight:500; line-height:1; letter-spacing:-.03em; }
.tc-vs-of{ font-size:15px; color:var(--dim); }
.tc-short-bar{ margin-top:8px; }
.tc-short-bar [data-slot=progress-track]{ height:6px; background:rgba(255,255,255,.14); }
.tc-short-bar [data-slot=progress-indicator]{ background:#fff; }
.tc-say{ margin-top:8px !important; font-size:17px !important; line-height:1.45 !important; color:rgba(255,255,255,.88) !important; text-wrap:pretty; text-align:start; }
.tc-dots{ display:inline-flex; gap:6px; padding-top:8px; }
.tc-dots i{ width:8px; height:8px; border-radius:50%; background:#fff; animation:tc-dot 1s ease-in-out infinite; }
.tc-dots i:nth-child(2){ animation-delay:.15s; } .tc-dots i:nth-child(3){ animation-delay:.3s; }
@keyframes tc-dot{ 0%,100%{ opacity:.25; } 50%{ opacity:1; } }
.tc-sheet-actions{ display:flex; gap:10px; }

/* buzzer */
.tc-buzzer{ position:fixed; inset:0; z-index:40; display:flex; flex-direction:column; justify-content:center; gap:12px; padding:32px 24px;
  background:var(--h); color:#fff; animation:tc-wipe 520ms var(--ease-out) both; }
.tc-buzzer[data-house=gold]{ color:var(--ink); }
@keyframes tc-wipe{ from{ clip-path:inset(0 0 100% 0); } to{ clip-path:inset(0 0 0 0); } }
.tc-buzz-time{ margin:0; font-family:var(--mono); font-size:15px; }
.tc-buzz-crown{ width:72px; }
.tc-buzz-win{ margin:0; font-size:clamp(40px,8vw,112px); font-weight:600; line-height:1.02; letter-spacing:-.02em; text-wrap:balance; }
[dir=rtl] .tc-buzz-win{ letter-spacing:0; line-height:1.3; }
.tc-buzz-sub{ margin:0; font-size:18px; opacity:.85; }
.tc-buzz-tally{ margin:16px 0 0; display:flex; gap:24px; font-size:22px; }
.tc-buzz-next{ margin:0; font-size:15px; opacity:.75; }
@media (min-width:1024px){ .tc-buzzer{ padding:80px; } .tc-buzz-crown{ width:120px; } }

/* intro */
.tc-intro{ position:fixed; inset:0; z-index:50; display:grid; place-items:end center; background:rgba(0,0,0,.6); backdrop-filter:blur(8px); padding:12px; padding-bottom:calc(env(safe-area-inset-bottom) + 12px); }
@media (min-width:1024px){ .tc-intro{ place-items:center; } }
.tc-intro-card{ width:100%; max-width:460px; display:flex; flex-direction:column; gap:18px; padding:24px; border-radius:20px; background:var(--ink-2); border:1px solid var(--line);
  animation:tc-rise 420ms var(--ease-out) both; }
@keyframes tc-rise{ from{ opacity:0; transform:translateY(16px);} to{ opacity:1; transform:none;} }
.tc-intro-title{ margin:0; font-size:24px; font-weight:600; line-height:1.2; }
.tc-intro-law{ margin:0; font-size:15px; color:var(--dim); }
.tc-intro-law b{ color:#fff; font-weight:600; }
.tc-rules{ margin:0; padding:0; list-style:none; display:flex; flex-direction:column; gap:12px; }
.tc-rules li{ display:flex; gap:12px; font-size:16px; line-height:1.4; }
.tc-rules li span{ flex:none; width:26px; height:26px; border-radius:50%; border:1px solid rgba(255,255,255,.35); display:grid; place-items:center; font-size:13px; }
.tc-reveal{ display:grid; grid-template-columns:auto minmax(0,1fr); column-gap:16px; row-gap:2px; align-items:center; padding:18px 2px; border-block:1px solid color-mix(in oklab, var(--h) 40%, transparent); }
.tc-crest{ grid-row:1 / span 3; width:44px; height:52px; fill:var(--h); filter:drop-shadow(0 6px 14px color-mix(in oklab, var(--h) 35%, transparent)); }
.tc-reveal-house{ font-size:14px; font-weight:600; color:var(--h); }
.tc-reveal-name{ margin:0; font-size:28px; font-weight:600; line-height:1.15; }

@media (prefers-reduced-motion: reduce){
  .tc *, .tc-sheet *, .tc-buzzer, .tc-intro-card{ animation-duration:1ms !important; animation-iteration-count:1 !important; }
  .tc-flash{ display:none; }
  .tc-ring-bar{ transition:none; }
}
`;
