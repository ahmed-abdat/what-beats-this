"use client";

import { CheckIcon, ChevronDownIcon, LanguagesIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const NAMES: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  ar: "العربية",
};

/** Compact language menu: shows the current language by its own name; options in a dropdown. */
export function LocaleMenu({
  locale,
  setLocale,
  className,
}: {
  locale: Locale;
  setLocale: (l: Locale) => void;
  className?: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Language"
        className={cn(
          "inline-flex h-11 items-center gap-2 rounded-full px-3.5 text-sm font-medium",
          "border border-current/20 text-current/85 transition-colors hover:bg-current/10",
          "outline-none focus-visible:ring-2 focus-visible:ring-current/40",
          className,
        )}
      >
        <LanguagesIcon className="size-4 opacity-70" aria-hidden />
        <span lang={locale}>{NAMES[locale]}</span>
        <ChevronDownIcon className="size-3.5 opacity-60" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        {(Object.keys(NAMES) as Locale[]).map((l) => (
          <DropdownMenuItem
            key={l}
            onClick={() => setLocale(l)}
            className="h-10 justify-between gap-4"
          >
            <span lang={l} dir={l === "ar" ? "rtl" : "ltr"}>
              {NAMES[l]}
            </span>
            {l === locale ? <CheckIcon className="size-4" aria-hidden /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
