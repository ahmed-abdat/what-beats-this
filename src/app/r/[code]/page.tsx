import { createClient } from "@supabase/supabase-js";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ROOM_CODE } from "@/lib/room-code";
import Game from "../../game";

export const metadata: Metadata = { robots: { index: false, follow: false } };

type RoomParams = { params: Promise<{ code: string }> };

export default function RoomPage({ params }: RoomParams) {
  return (
    <Suspense>
      <RoomGame params={params} />
    </Suspense>
  );
}

async function RoomGame({ params }: RoomParams) {
  const code = (await params).code.toUpperCase();
  if (!ROOM_CODE.test(code)) notFound();

  const client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
  const { data: roomId, error } = await client.rpc("resolve_room", {
    p_code: code,
  });
  if (error) throw new Error("Could not look up the room", { cause: error });
  if (roomId === null) notFound();

  return <Game roomId={roomId} roomCode={code} />;
}
