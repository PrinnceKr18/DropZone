import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Maximize } from "lucide-react";

import { HostRoomRegister } from "@/components/rooms/host-room-register";
import { RoomHost } from "@/components/rooms/room-host";
import { Button } from "@/components/ui/button";
import { requireUserPage } from "@/lib/auth-guards";
import { normalizeRoomCode } from "@/lib/rooms/core";
import { getRoomMeta } from "@/lib/rooms/service";

type Props = { params: Promise<{ code: string }> };

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Host party room", robots: { index: false } };

export default async function RoomHostPage({ params }: Props) {
  const code = normalizeRoomCode((await params).code);
  if (!code) notFound();
  const user = await requireUserPage(`/room/${code}/host`);
  const room = await getRoomMeta(code);
  if (!room) notFound();
  // server-side ownership check: everyone else gets the guest view
  if (room.hostId !== user.id && user.role !== "ADMIN") redirect(`/room/${code}`);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-12">
      <HostRoomRegister code={code} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm tracking-widest text-neon-cyan uppercase">Hosting</p>
          <h1 className="text-4xl md:text-5xl">{room.title}</h1>
        </div>
        <Button asChild variant="outline">
          <Link href="/set/now">
            <Maximize aria-hidden /> Party mode
          </Link>
        </Button>
      </div>
      <p className="mb-6 text-sm text-muted-foreground">
        Play any set (it keeps playing in the bar below), then tap <strong>Play next</strong> on a
        request to drop it in right after the current song. Guests see what&apos;s playing.
      </p>
      <RoomHost code={code} />
    </div>
  );
}
