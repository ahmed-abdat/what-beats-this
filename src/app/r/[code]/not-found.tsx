"use client";

import { useEffect, useState } from "react";
import { UnknownRoom } from "@/components/unknown-room";
import { detectLocale, type Locale } from "@/lib/i18n";

export default function RoomNotFound() {
  const [locale, setLocale] = useState<Locale>("en");
  useEffect(() => setLocale(detectLocale()), []);
  return <UnknownRoom locale={locale} />;
}
