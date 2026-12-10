export type Locale = "en" | "fr" | "ar";

export const LOCALES: Locale[] = ["en", "fr", "ar"];

const LAWS: Record<string, Record<Locale, string>> = {
  SOFTER: { en: "SOFTER", fr: "PLUS DOUX", ar: "الأنعم" },
  HEAVIER: { en: "HEAVIER", fr: "PLUS LOURD", ar: "الأثقل" },
  OLDER: { en: "OLDER", fr: "PLUS VIEUX", ar: "الأقدم" },
  SHINIER: { en: "SHINIER", fr: "PLUS BRILLANT", ar: "الأكثر لمعانًا" },
  ROUNDER: { en: "ROUNDER", fr: "PLUS ROND", ar: "الأكثر استدارة" },
  STRANGER: { en: "STRANGER", fr: "PLUS ÉTRANGE", ar: "الأغرب" },
  "MORE USEFUL": { en: "MORE USEFUL", fr: "PLUS UTILE", ar: "الأنفع" },
  SMALLER: { en: "SMALLER", fr: "PLUS PETIT", ar: "الأصغر" },
  "MORE COLORFUL": {
    en: "MORE COLORFUL",
    fr: "PLUS COLORÉ",
    ar: "الأكثر ألوانًا",
  },
  LOUDER: { en: "LOUDER", fr: "PLUS BRUYANT", ar: "الأعلى صوتًا" },
};

export function lawName(law: string, locale: Locale): string {
  return LAWS[law]?.[locale] ?? law;
}

const STRINGS = {
  en: {
    title: "What Beats This?",
    law: "Today's law",
    wins: "wins",
    champion: "Champion",
    defences: "defences",
    beatIt: "Beat it",
    judging: "The court deliberates…",
    crowned: "CROWNED",
    notEnough: "Not enough",
    rejected: "Objection",
    recess: "The court is in recess. Try again.",
    slow: "One case at a time. Breathe.",
    again: "Try another",
    vs: "to beat",
    empty: "Empty throne",
    live: "live",
  },
  fr: {
    title: "Qui bat ça ?",
    law: "Loi du jour",
    wins: "gagne",
    champion: "Champion",
    defences: "défenses",
    beatIt: "Bats-le",
    judging: "La cour délibère…",
    crowned: "COURONNÉ",
    notEnough: "Pas assez",
    rejected: "Objection",
    recess: "La cour suspend la séance. Réessaie.",
    slow: "Une affaire à la fois. Respire.",
    again: "Encore",
    vs: "à battre",
    empty: "Trône vide",
    live: "en direct",
  },
  ar: {
    title: "ما الذي يتفوّق على هذا؟",
    law: "قانون اليوم",
    wins: "يفوز",
    champion: "البطل",
    defences: "دفاعات",
    beatIt: "تحدَّه",
    judging: "المحكمة تتداول…",
    crowned: "تُوِّج",
    notEnough: "غير كافٍ",
    rejected: "اعتراض",
    recess: "المحكمة في استراحة. حاول مجددًا.",
    slow: "قضية واحدة في كل مرة. تمهّل.",
    again: "جرّب غيره",
    vs: "للتفوق عليه",
    empty: "العرش شاغر",
    live: "مباشر",
  },
} satisfies Record<Locale, Record<string, string>>;

export type Strings = (typeof STRINGS)["en"];

export function strings(locale: Locale): Strings {
  return STRINGS[locale];
}

export function detectLocale(): Locale {
  if (typeof window === "undefined") return "en";
  const q = new URLSearchParams(window.location.search).get("lang");
  if (q && (LOCALES as string[]).includes(q)) return q as Locale;
  const nav = navigator.language.slice(0, 2);
  return (LOCALES as string[]).includes(nav) ? (nav as Locale) : "en";
}
