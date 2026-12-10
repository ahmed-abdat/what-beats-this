"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Strings } from "@/lib/i18n";
import { ROOM_CODE, roomPath } from "@/lib/room-code";

export function RoomCodeForm({
  t,
  label = t.haveRoomCode,
}: {
  t: Strings;
  label?: string;
}) {
  const id = useId();
  const router = useRouter();
  const [code, setCode] = useState("");
  return (
    <form
      className="flex w-full max-w-sm flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (ROOM_CODE.test(code)) router.push(roomPath(code));
      }}
    >
      <Label htmlFor={id}>{label}</Label>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          id={id}
          dir="ltr"
          translate="no"
          className="h-11 min-w-24 flex-1 border-cream/25 font-mono tracking-widest text-cream focus-visible:border-gold focus-visible:ring-gold/25 md:text-base"
          value={code}
          maxLength={6}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) =>
            setCode(
              event.target.value
                .toUpperCase()
                .replace(/[^ABCDEFGHJKMNPQRSTUVWXYZ23456789]/g, "")
                .slice(0, 6),
            )
          }
        />
        <Button
          type="submit"
          className="h-11 bg-gold text-ink hover:bg-gold/85"
          disabled={!ROOM_CODE.test(code)}
        >
          {t.joinRoom}
        </Button>
      </div>
    </form>
  );
}
