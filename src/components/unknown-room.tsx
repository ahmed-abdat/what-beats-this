import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { RoomCodeForm } from "@/components/room-code-form";
import { type Locale, strings } from "@/lib/i18n";

export function UnknownRoom({ locale }: { locale: Locale }) {
  const t = strings(locale);
  return (
    <main
      className="grid min-h-svh place-items-center bg-ink px-6 py-12 text-cream"
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
    >
      <div className="flex w-full max-w-md flex-col items-start gap-8">
        <Logo locale={locale} className="text-lg text-gold" />
        <div className="flex flex-col gap-3">
          <h1 className="text-balance text-4xl font-semibold rtl:leading-snug sm:text-5xl">
            {t.unknownCode}
          </h1>
          <p className="text-cream/75">{t.unknownCodeHint}</p>
        </div>
        <RoomCodeForm t={t} label={t.enterRoomCode} />
        <Link
          href="/"
          className="text-sm text-gold underline underline-offset-4"
        >
          {t.publicCourt}
        </Link>
      </div>
    </main>
  );
}
