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

// Crown whose body is a camera-shutter iris: the court, the photo, the Judge's eye.
// One silhouette; ring, aperture and 5 blade gaps are evenodd cut-outs.
// Drawn on a 48 grid with no detail under 3 units, so it holds at 16-24px.
export const MARK_PATH =
  "M8.53 24.23 8.52 24.77 7.82 27.29 7.54 29.29 7.55 31.72 7.90 34.11 8.60 36.43 9.64 38.63 10.99 40.65 12.62 42.44 14.49 43.99 16.57 45.23 18.83 46.17 21.19 46.76 23.60 47 26.03 46.87 28.41 46.40 30.69 45.58 32.14 44.85 33.82 43.76 35.08 42.73 36.22 41.59 37.25 40.33 38.16 38.98 39.08 37.19 39.66 35.68 40.32 32.93 40.50 30.10 40.26 27.67 39.45 24.35 43.21 9.92 43.24 9.36 43.09 8.79 42.68 8.22 42.07 7.85 41.43 7.74 40.74 7.88 33.46 13.28 32.97 13.47 32.45 13.44 31.79 12.96 25.39 3.56 24.78 3.08 24.01 2.90 23.25 3.07 22.61 3.56 16.21 12.96 15.55 13.44 15.03 13.47 14.54 13.28 7.42 7.96 6.63 7.74 5.79 7.90 5.32 8.22 4.96 8.68 4.77 9.27 4.77 9.83Z" +
  "M37.50 30.17 37.30 32.81 36.60 35.36 35.41 37.72 33.78 39.81 31.77 41.54 29.47 42.84 26.96 43.67 24.33 44 21.69 43.80 19.14 43.10 16.78 41.91 14.69 40.28 12.96 38.27 11.66 35.97 10.83 33.46 10.50 30.83 10.70 28.19 11.40 25.64 12.59 23.28 14.22 21.19 16.23 19.46 18.53 18.16 21.04 17.33 23.67 17 26.31 17.20 28.86 17.90 31.22 19.09 33.31 20.72 35.04 22.73 36.34 25.03 37.17 27.54Z" +
  "M34.50 30.76 34.39 28.96 33.89 26.96 33.14 25.32 32.11 23.84 29.35 24.37 26.71 25.42 29.86 27.71 31.49 29.09 33 30.72 34.30 32.52Z" +
  "M32.85 36.16 31.49 33.70 29.67 31.51 28.47 35.21 27.66 37.19 26.58 39.13 25.26 40.92 27.54 40.39 29.62 39.37 31.42 37.92Z" +
  "M21.35 40.66 23.27 38.61 24.80 36.21 20.90 36.21 18.77 36.05 16.59 35.62 14.48 34.92 15.72 36.96 17.34 38.62 19.28 39.88Z" +
  "M13.52 31.12 16.06 32.31 18.82 33.02 17.61 29.31 17.11 27.24 16.84 25.03 16.85 22.81 15.42 24.45 14.30 26.48 13.65 28.70 13.51 29.98Z" +
  "M20.17 20.72 19.82 23.51 20 26.35 23.16 24.06 24.97 22.94 26.99 22.01 29.11 21.33 27.05 20.45 24.77 20.03 22.46 20.11Z";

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
