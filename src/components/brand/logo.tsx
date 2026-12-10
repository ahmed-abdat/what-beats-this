import type { CSSProperties } from "react";

export type BrandLocale = "en" | "fr" | "ar";

// One global English name in every locale (owner decision: global, English-first audience).
export const BRAND_NAME: Record<BrandLocale, string> = {
  en: "What Beats This?",
  fr: "What Beats This?",
  ar: "What Beats This?",
};

// Arabic readers also get the name's meaning, shown under the English name.
export const BRAND_NAME_AR = "ما الذي يغلب هذا؟";

// Tagline under the name, translated.
export const BRAND_CALL: Record<BrandLocale, string> = {
  en: "Snap it. Beat it. Take the throne.",
  fr: "Photographie. Surpasse. Prends le trône.",
  ar: "صوِّر. تفوَّق. اعتلِ العرش.",
};

// One silhouette, three readings: a crown, a camera body, the Judge's eye.
// Drawn on a 48 grid with no detail under 3 units, so it holds at 16-24px.
const MARK_PATH =
  "M5 11.5 14.5 21 24 6.5 33.5 21 43 11.5V37a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Z" +
  "M24 21.5a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z" +
  "M24 26a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path fillRule="evenodd" d={MARK_PATH} />
    </svg>
  );
}

const rootStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.32em",
  lineHeight: 1,
  whiteSpace: "nowrap",
};

const markStyle: CSSProperties = {
  width: "1.15em",
  height: "1.15em",
  flex: "none",
};

/**
 * Mark + wordmark. Size it with font-size and colour it with `color`.
 * The wordmark is real text: it uses `--font-brand` when the caller sets it
 * (a Latin display face for en/fr, an Arabic display face for ar) and the
 * inherited font otherwise. Arabic gets no tracking, so its letters stay joined.
 */
export function Logo({
  className,
  locale = "en",
}: {
  className?: string;
  locale?: BrandLocale;
}) {
  const isArabic = locale === "ar";
  return (
    <span
      className={className}
      lang={locale}
      dir={isArabic ? "rtl" : "ltr"}
      translate="no"
      style={rootStyle}
    >
      <span style={markStyle}>
        <LogoMark />
      </span>
      <span
        style={{
          display: "inline-flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: "0.18em",
        }}
      >
        <span
          lang="en"
          dir="ltr"
          style={{
            fontFamily: "var(--font-brand, inherit)",
            fontWeight: 700,
            letterSpacing: "0.01em",
          }}
        >
          {BRAND_NAME[locale]}
        </span>
        {isArabic ? (
          <span
            lang="ar"
            dir="rtl"
            style={{
              display: "block",
              fontSize: "0.62em",
              fontWeight: 600,
              opacity: 0.8,
              fontFamily: "var(--font-brand-ar, var(--font-brand, inherit))",
            }}
          >
            {BRAND_NAME_AR}
          </span>
        ) : null}
      </span>
    </span>
  );
}
