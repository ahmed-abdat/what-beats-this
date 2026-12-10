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
    closed: "The court is closed to new cases.",
    barred: "Barred from court",
    banned: "The host has removed you from the court.",
    changeName: "Change name",
    saveName: "Save name",
    savingName: "Saving…",
    cancel: "Cancel",
    invalidName: "Use 2–24 characters without control characters.",
    nameSaveError: "Couldn’t save your name. Try again.",
    nameLoadError: "Couldn’t load your name.",
    retryName: "Try again",
    joinedGold: "joined House Gold",
    joinedIndigo: "joined House Indigo",
    lobby: "Court opens soon",
    lobbyHint: "The host will open the court when everyone is ready.",
    paused: "Court in recess",
    pausedHint: "The clock stays put until the host resumes play.",
    ended: "Court adjourned",
    noRanking: "The court heard no cases.",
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
    closed: "La cour ne reçoit plus de nouvelles affaires.",
    barred: "Exclu de la cour",
    banned: "Tu as été exclu de la cour.",
    changeName: "Changer de nom",
    saveName: "Enregistrer",
    savingName: "Enregistrement…",
    cancel: "Annuler",
    invalidName:
      "Utilise entre 2 et 24 caractères, sans caractères de contrôle.",
    nameSaveError: "Ton nom n’a pas été enregistré. Réessaie.",
    nameLoadError: "Impossible de charger ton nom.",
    retryName: "Réessayer",
    joinedGold: "a rejoint la Maison d’Or",
    joinedIndigo: "a rejoint la Maison Indigo",
    lobby: "La cour ouvre bientôt",
    lobbyHint: "La cour ouvrira dès que tout le monde sera prêt.",
    paused: "La cour est en pause",
    pausedHint: "Le chrono reste à l’arrêt jusqu’à la reprise.",
    ended: "La séance est levée",
    noRanking: "La cour n’a entendu aucune affaire.",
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
    closed: "المحكمة مغلقة أمام القضايا الجديدة.",
    barred: "الاستبعاد من المحكمة",
    banned: "استبعدك المضيف من المحكمة.",
    changeName: "تغيير الاسم",
    saveName: "حفظ الاسم",
    savingName: "جارٍ الحفظ…",
    cancel: "إلغاء",
    invalidName: "اكتب من حرفين إلى 24 حرفًا من دون محارف تحكّم.",
    nameSaveError: "تعذّر حفظ اسمك. حاول مجددًا.",
    nameLoadError: "تعذّر تحميل اسمك.",
    retryName: "حاول مجددًا",
    joinedGold: "انضم إلى الدار الذهبية",
    joinedIndigo: "انضم إلى دار النيلي",
    lobby: "تفتح المحكمة قريبًا",
    lobbyHint: "سيفتح المضيف المحكمة عندما يستعد الجميع.",
    paused: "المحكمة في استراحة",
    pausedHint: "تبقى الساعة متوقفة حتى يستأنف المضيف اللعب.",
    ended: "رُفعت الجلسة",
    noRanking: "لم تنظر المحكمة في أي قضية.",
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
