import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { RoomGuest } from "@/components/rooms/room-guest";
import { normalizeRoomCode } from "@/lib/rooms/core";
import { getRoomMeta } from "@/lib/rooms/service";

type Props = { params: Promise<{ code: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = normalizeRoomCode((await params).code);
  const room = code ? await getRoomMeta(code) : null;
  return {
    title: room ? `${room.title} — request a song` : "Party room",
    // private, short-lived pages
    robots: { index: false, follow: false },
  };
}

export default async function RoomGuestPage({ params }: Props) {
  const raw = (await params).code;
  const code = normalizeRoomCode(raw);
  if (!code) notFound();
  if (code !== raw) redirect(`/room/${code}`); // canonical uppercase link
  if (!(await getRoomMeta(code))) notFound();
  return (
    <div className="px-4 py-8 md:py-12">
      <RoomGuest code={code} />
    </div>
  );
}
