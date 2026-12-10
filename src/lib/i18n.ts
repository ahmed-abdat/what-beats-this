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

export const JESTER_PLAYER_ID = "aadd5d5f-be71-4c10-ba47-838ac9496739";
export const JESTER_NAME = "The Jester";

// Use the seeded English joke as the key. Some labels are reused under other laws.
const JESTER_LINES: Record<
  string,
  Record<Exclude<Locale, "en">, { label: string; joke: string }>
> = {
  "Soft only in its opinions": {
    fr: { label: "Livre de poche", joke: "Il n’a de doux que ses opinions." },
    ar: { label: "كتاب ورقي", joke: "لا لين فيه إلا في آرائه." },
  },
  "Comfort, after a long negotiation": {
    fr: {
      label: "Veste en jean",
      joke: "Confortable, après de longues négociations.",
    },
    ar: { label: "سترة جينز", joke: "مريحة، بعد مفاوضات طويلة." },
  },
  "The court notes it has been worn": {
    fr: {
      label: "Chaussette en laine",
      joke: "La cour constate qu’elle a déjà été portée.",
    },
    ar: { label: "جورب صوفي", joke: "تسجّل المحكمة أنه لُبس من قبل." },
  },
  "Summoned damp. Testimony accepted": {
    fr: {
      label: "Serviette de bain",
      joke: "Convoquée encore humide. Témoignage accepté.",
    },
    ar: { label: "منشفة حمّام", joke: "حضرت مبلّلة. قُبلت شهادتها." },
  },
  "The court will reconvene after a nap": {
    fr: {
      label: "Couverture polaire",
      joke: "La cour reprendra après la sieste.",
    },
    ar: { label: "بطانية ناعمة", joke: "تُستأنف الجلسة بعد القيلولة." },
  },
  "It gleams only in spirit": {
    fr: { label: "Cuillère en bois", joke: "Elle ne brille qu’en esprit." },
    ar: { label: "ملعقة خشبية", joke: "لا تلمع إلا في خيالها." },
  },
  "A modest shine, mostly tea": {
    fr: {
      label: "Tasse en céramique",
      joke: "Un éclat discret, surtout du thé.",
    },
    ar: { label: "كوب خزفي", joke: "لمعان خفيف، معظمه من الشاي." },
  },
  "Fingerprints entered as evidence": {
    fr: {
      label: "Écran de téléphone",
      joke: "Les empreintes sont versées au dossier.",
    },
    ar: { label: "شاشة هاتف", joke: "أُدرجت البصمات ضمن الأدلة." },
  },
  "They jingle. The court allows it": {
    fr: {
      label: "Trousseau de clés",
      joke: "Ça cliquette. La cour le tolère.",
    },
    ar: { label: "حزمة مفاتيح", joke: "لها رنين. المحكمة تسمح به." },
  },
  "The court sees itself, upside down": {
    fr: {
      label: "Cuillère en acier",
      joke: "La cour s’y voit, la tête en bas.",
    },
    ar: { label: "ملعقة فولاذية", joke: "ترى المحكمة انعكاسها رأسًا على عقب." },
  },
  "Four corners. All four objected": {
    fr: {
      label: "Téléphone",
      joke: "Quatre coins. Tous les quatre ont objecté.",
    },
    ar: { label: "هاتف", joke: "أربع زوايا. اعترضت كلّها." },
  },
  "Round, until the handle spoke": {
    fr: {
      label: "Tasse à café",
      joke: "Ronde, jusqu’à ce que l’anse prenne la parole.",
    },
    ar: { label: "كوب قهوة", joke: "مستدير، إلى أن تكلّم المقبض." },
  },
  "A circle with ridges and ambition": {
    fr: {
      label: "Bouchon de bouteille",
      joke: "Un cercle avec des rainures et de l’ambition.",
    },
    ar: { label: "غطاء زجاجة", joke: "دائرة مسنّنة وطموحة." },
  },
  "Round from one side only": {
    fr: { label: "Pièce de monnaie", joke: "Ronde, vue d’un seul côté." },
    ar: { label: "قطعة نقدية", joke: "تبدو مستديرة من جهة واحدة فقط." },
  },
  "Close. The egg knows what it did": {
    fr: {
      label: "Œuf",
      joke: "Presque. L’œuf sait très bien ce qu’il a fait.",
    },
    ar: { label: "بيضة", joke: "كادت تفوز. والبيضة تعرف ما فعلته." },
  },
  "One colour, and it is barely trying": {
    fr: {
      label: "Tasse blanche",
      joke: "Une seule couleur, et elle fait à peine un effort.",
    },
    ar: { label: "كوب أبيض", joke: "لون واحد، وبالكاد يبذل جهدًا." },
  },
  "Blue. The court waited for more": {
    fr: { label: "Jean bleu", joke: "Bleu. La cour attendait la suite." },
    ar: {
      label: "بنطال جينز أزرق",
      joke: "أزرق. انتظرت المحكمة بقيّة الألوان.",
    },
  },
  "Two colours taking turns": {
    fr: { label: "Chaussette rayée", joke: "Deux couleurs qui se relaient." },
    ar: { label: "جورب مخطّط", joke: "لونان يتناوبان الظهور." },
  },
  "Loud before breakfast": {
    fr: {
      label: "Boîte de céréales",
      joke: "Ça crie avant même le petit déjeuner.",
    },
    ar: { label: "علبة حبوب الإفطار", joke: "ألوان صارخة قبل الإفطار." },
  },
  "Red, fast, and parked on the bench": {
    fr: {
      label: "Voiture miniature",
      joke: "Rouge, rapide et garée sur le banc.",
    },
    ar: { label: "سيارة لعبة", joke: "حمراء وسريعة ومتوقفة على المقعد." },
  },
  "Small for a desk. Large for a pocket": {
    fr: {
      label: "Ordinateur portable",
      joke: "Petit pour un bureau. Grand pour une poche.",
    },
    ar: { label: "حاسوب محمول", joke: "صغير على مكتب. كبير على جيب." },
  },
  "The court has held smaller grudges": {
    fr: {
      label: "Tasse à café",
      joke: "La cour a nourri des rancunes plus petites.",
    },
    ar: { label: "كوب قهوة", joke: "سبق للمحكمة أن أضمرت ضغائن أصغر حجمًا." },
  },
  "Fits the hand, and the motive": {
    fr: { label: "Briquet", joke: "Tient dans la main. Colle au mobile." },
    ar: { label: "ولّاعة", joke: "تلائم اليد، وتناسب الدافع." },
  },
  "Small enough to lose. Often is": {
    fr: {
      label: "Clé de maison",
      joke: "Assez petite pour se perdre. Et ça lui arrive.",
    },
    ar: { label: "مفتاح المنزل", joke: "صغير بما يكفي ليضيع. وكثيرًا ما يضيع." },
  },
  "The treasury asks for it back": {
    fr: { label: "Pièce de monnaie", joke: "Le Trésor la réclame." },
    ar: { label: "قطعة نقدية", joke: "الخزانة تطالب باستردادها." },
  },
  "A banana. The court has seen one": {
    fr: { label: "Banane", joke: "Une banane. La cour en a déjà vu une." },
    ar: { label: "موزة", joke: "موزة. سبق للمحكمة أن رأت واحدة." },
  },
  "Its partner declined to appear": {
    fr: {
      label: "Chaussette dépareillée",
      joke: "Sa jumelle a refusé de comparaître.",
    },
    ar: { label: "جورب فردي", joke: "رفض الجورب الآخر المثول أمام المحكمة." },
  },
  "One tine has its own ideas": {
    fr: {
      label: "Fourchette à dent tordue",
      joke: "Une dent n’en fait qu’à sa tête.",
    },
    ar: { label: "شوكة بسنّ معوجّة", joke: "إحدى أسنانها لها رأي آخر." },
  },
  "No longer answers to mug": {
    fr: {
      label: "Tasse remplie de stylos",
      joke: "Elle ne répond plus au nom de tasse.",
    },
    ar: { label: "كوب فيه أقلام", joke: "لم يعد يستجيب حين يُنادى: يا كوب." },
  },
  "It stared back. The court blinked": {
    fr: {
      label: "Canard en caoutchouc",
      joke: "Il a soutenu le regard. La cour a cligné des yeux.",
    },
    ar: { label: "بطّة مطاطية", joke: "ردّت النظرة. رمشت المحكمة." },
  },
};

export function jesterLine(joke: string | null | undefined, locale: Locale) {
  if (!joke || locale === "en") return undefined;
  return JESTER_LINES[joke]?.[locale];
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
    judgeMissed: "The Judge didn't catch that. Snap again.",
    closed: "The court is closed to new cases.",
    barred: "Barred from court",
    banned: "The host has removed you from the court.",
    changeName: "Change name",
    saveName: "Save name",
    savingName: "Saving…",
    cancel: "Cancel",
    invalidName:
      "Pick a name of 2 to 24 letters. Some characters and words aren’t allowed.",
    nameLocked: "The host has set your name, so it can’t be changed.",
    nameSaveError: "Couldn’t save your name. Try again.",
    nameLoadError: "Couldn’t load your name.",
    retryName: "Try again",
    joinedGold: "joined House Gold",
    joinedIndigo: "joined House Indigo",
    lobby: "Court opens soon",
    lobbyHint: "The host will open the court when everyone is ready.",
    youAreIn: "You're in",
    paused: "Court in recess",
    pausedHint: "The clock stays put until the host resumes play.",
    ended: "Court adjourned",
    roomExpired: "This room has expired",
    roomFull: "This room used its 150 photos",
    dailyLimit: "The Judge is resting until tomorrow",
    wrongRoom: "You joined another room",
    goToRoom: "Go to your room",
    unknownCode: "Room code not found",
    unknownCodeHint: "Check the code with your host and try again.",
    playerCap: "This room has reached its 30-player limit",
    haveRoomCode: "Have a room code?",
    enterRoomCode: "Enter a room code",
    joinRoom: "Join room",
    roomCode: "Room code",
    roomQr: "Scan to join the room",
    publicCourt: "Public court",
    startRoom: "Start a room",
    startingRoom: "Starting room…",
    roomTitle: "Room title",
    roomTitleHint: "2–40 characters",
    roomTitleInvalid: "Enter a title with 2–40 characters.",
    hostMagicLink: "Sign in with an email link to start a room.",
    roomExists: "You already have an open room.",
    roomCreateFailed: "Couldn’t start the room. Try again.",
    roomPicker: "Moderate a room",
    loadingRooms: "Loading rooms…",
    photosUsed: "Photos used",
    timeLeft: "Time left",
    openStage: "Open stage",
    joinLink: "Join link",
    copyLink: "Copy link",
    copyingLink: "Copying…",
    joinLinkCopied: "Join link copied",
    copyLinkManually: "Select and copy the link manually.",
    noRanking: "The court heard no cases.",
    slow: "One case at a time. Breathe.",
    again: "Try another",
    back: "Back",
    snapSomething: "Snap something",
    beatTarget: "beat",
    introPitch: "Snap an object that fits the law to take the throne.",
    howToPlay: "How to play",
    vs: "to beat",
    empty: "Empty throne",
    emptyThroneHint:
      "The first real object that fits the law takes the throne.",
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
    judgeMissed: "Le Juge n’a pas pu évaluer ta photo. Prends-en une autre.",
    closed: "La cour ne reçoit plus de nouvelles affaires.",
    barred: "Exclu de la cour",
    banned: "Tu as été exclu de la cour.",
    changeName: "Changer de nom",
    saveName: "Enregistrer",
    savingName: "Enregistrement…",
    cancel: "Annuler",
    invalidName:
      "Choisis un nom de 2 à 24 lettres. Certains caractères et mots sont refusés.",
    nameLocked: "L’hôte a fixé ton nom, il ne peut plus être changé.",
    nameSaveError: "Ton nom n’a pas été enregistré. Réessaie.",
    nameLoadError: "Impossible de charger ton nom.",
    retryName: "Réessayer",
    joinedGold: "a rejoint la Maison d’Or",
    joinedIndigo: "a rejoint la Maison Indigo",
    lobby: "La cour ouvre bientôt",
    lobbyHint: "La cour ouvrira dès que tout le monde sera prêt.",
    youAreIn: "Tu es dans la cour",
    paused: "La cour est en pause",
    pausedHint: "Le chrono reste à l’arrêt jusqu’à la reprise.",
    ended: "La séance est levée",
    roomExpired: "Ce salon a expiré",
    roomFull: "Ce salon a utilisé ses 150 photos",
    dailyLimit: "Le Juge se repose jusqu’à demain",
    wrongRoom: "Tu as rejoint un autre salon",
    goToRoom: "Aller dans ton salon",
    unknownCode: "Code de salon introuvable",
    unknownCodeHint: "Vérifie le code auprès de ton hôte et réessaie.",
    playerCap: "Ce salon a atteint sa limite de 30 joueurs",
    haveRoomCode: "Tu as un code de salon ?",
    enterRoomCode: "Saisis un code de salon",
    joinRoom: "Rejoindre",
    roomCode: "Code du salon",
    roomQr: "Scanne pour rejoindre le salon",
    publicCourt: "Cour publique",
    startRoom: "Créer un salon",
    startingRoom: "Création du salon…",
    roomTitle: "Nom du salon",
    roomTitleHint: "2–40 caractères",
    roomTitleInvalid: "Saisis un nom de 2 à 40 caractères.",
    hostMagicLink:
      "Connecte-toi avec un lien reçu par e-mail pour créer un salon.",
    roomExists: "Tu as déjà un salon ouvert.",
    roomCreateFailed: "Impossible de créer le salon. Réessaie.",
    roomPicker: "Modérer un salon",
    loadingRooms: "Chargement des salons…",
    photosUsed: "Photos utilisées",
    timeLeft: "Temps restant",
    openStage: "Ouvrir l’écran de jeu",
    joinLink: "Lien d’invitation",
    copyLink: "Copier le lien",
    copyingLink: "Copie en cours…",
    joinLinkCopied: "Lien d’invitation copié",
    copyLinkManually: "Sélectionne et copie le lien manuellement.",
    noRanking: "La cour n’a entendu aucune affaire.",
    slow: "Une affaire à la fois. Respire.",
    again: "Réessayer",
    back: "Retour",
    snapSomething: "Photographie quelque chose de",
    beatTarget: "dépasse",
    introPitch:
      "Photographie un objet qui respecte la loi pour prendre le trône.",
    howToPlay: "Comment jouer",
    vs: "à battre",
    empty: "Trône vide",
    emptyThroneHint:
      "Le premier vrai objet qui respecte la loi prend le trône.",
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
    judgeMissed: "لم يتمكّن القاضي من تقييم صورتك. التقط صورة أخرى.",
    closed: "المحكمة مغلقة أمام القضايا الجديدة.",
    barred: "الاستبعاد من المحكمة",
    banned: "استبعدك المضيف من المحكمة.",
    changeName: "تغيير الاسم",
    saveName: "حفظ الاسم",
    savingName: "جارٍ الحفظ…",
    cancel: "إلغاء",
    invalidName:
      "اختر اسمًا من حرفين إلى 24 حرفًا. بعض المحارف والكلمات غير مسموح بها.",
    nameLocked: "ثبّت المضيف اسمك، فلا يمكن تغييره.",
    nameSaveError: "تعذّر حفظ اسمك. حاول مجددًا.",
    nameLoadError: "تعذّر تحميل اسمك.",
    retryName: "حاول مجددًا",
    joinedGold: "انضم إلى الدار الذهبية",
    joinedIndigo: "انضم إلى دار النيلي",
    lobby: "تفتح المحكمة قريبًا",
    lobbyHint: "سيفتح المضيف المحكمة عندما يستعد الجميع.",
    youAreIn: "أنت في المحكمة",
    paused: "المحكمة في استراحة",
    pausedHint: "تبقى الساعة متوقفة حتى يستأنف المضيف اللعب.",
    ended: "رُفعت الجلسة",
    roomExpired: "انتهت مدة هذه الغرفة",
    roomFull: "استخدمت هذه الغرفة صورها الـ150",
    dailyLimit: "القاضي يستريح حتى الغد",
    wrongRoom: "انضممت إلى غرفة أخرى",
    goToRoom: "اذهب إلى غرفتك",
    unknownCode: "لم نجد غرفة بهذا الرمز",
    unknownCodeHint: "تحقّق من الرمز مع المضيف وحاول مجددًا.",
    playerCap: "بلغت هذه الغرفة الحد الأقصى وهو 30 لاعبًا",
    haveRoomCode: "هل لديك رمز غرفة؟",
    enterRoomCode: "أدخل رمز الغرفة",
    joinRoom: "انضم إلى الغرفة",
    roomCode: "رمز الغرفة",
    roomQr: "امسح الرمز للانضمام إلى الغرفة",
    publicCourt: "المحكمة العامة",
    startRoom: "أنشئ غرفة",
    startingRoom: "جارٍ إنشاء الغرفة…",
    roomTitle: "اسم الغرفة",
    roomTitleHint: "من 2 إلى 40 حرفًا",
    roomTitleInvalid: "أدخل اسمًا من 2 إلى 40 حرفًا.",
    hostMagicLink: "سجّل الدخول عبر رابط البريد الإلكتروني لإنشاء غرفة.",
    roomExists: "لديك غرفة مفتوحة بالفعل.",
    roomCreateFailed: "تعذّر إنشاء الغرفة. حاول مجددًا.",
    roomPicker: "إدارة غرفة",
    loadingRooms: "جارٍ تحميل الغرف…",
    photosUsed: "الصور المستخدمة",
    timeLeft: "الوقت المتبقي",
    openStage: "افتح شاشة العرض",
    joinLink: "رابط الانضمام",
    copyLink: "انسخ الرابط",
    copyingLink: "جارٍ نسخ الرابط…",
    joinLinkCopied: "تم نسخ رابط الانضمام",
    copyLinkManually: "حدّد الرابط وانسخه يدويًا.",
    noRanking: "لم تنظر المحكمة في أي قضية.",
    slow: "قضية واحدة في كل مرة. تمهّل.",
    again: "جرّب غيره",
    back: "رجوع",
    snapSomething: "صوّر شيئًا يوافق قانون",
    beatTarget: "تجاوز",
    introPitch: "صوّر غرضًا يوافق القانون لتأخذ العرش.",
    howToPlay: "طريقة اللعب",
    vs: "للتفوق عليه",
    empty: "العرش شاغر",
    emptyThroneHint: "أول غرض حقيقي يوافق القانون يأخذ العرش.",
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
