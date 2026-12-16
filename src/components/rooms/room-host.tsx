"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronUp,
  Copy,
  ListPlus,
  Loader2,
  Power,
  Share2,
  SkipForward,
  Undo2,
  Wifi,
} from "lucide-react";

import { endRoom, reportNowPlaying, updateRequestStatus } from "@/app/actions/rooms";
import { Button } from "@/components/ui/button";
import type { RoomRequestDto } from "@/lib/rooms/types";
import { cn } from "@/lib/utils";
import { useHostRoom } from "@/stores/host-room";
import { useCurrentSongId, usePlayer } from "@/stores/player";
import { RoomQr } from "./room-qr";
import { SongLine } from "./song-line";
import { useRoomFeed, type RoomFeed } from "./use-room-feed";

type Props = { code: string; compact?: boolean };

const formatCode = (c: string) => `${c.slice(0, 3)} ${c.slice(3)}`;

export function RoomHost({ code, compact = false }: Props) {
  const feed = useRoomFeed(code);
  const [joinUrl, setJoinUrl] = useState(`/room/${code}`);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const playNext = usePlayer((s) => s.playNext);
  const playerQueue = usePlayer((s) => s.queue);
  const playerIndex = usePlayer((s) => s.index);
  const setHostCode = useHostRoom((s) => s.setCode);

  useEffect(() => setJoinUrl(`${window.location.origin}/room/${code}`), [code]);

  const { state } = feed;
  const open = state?.room.open ?? true;
  useEffect(() => {
    if (state && (!state.room.open || !state.viewer.isHost)) {
      // stop advertising a room we no longer run
      if (useHostRoom.getState().code === code) setHostCode(null);
    }
  }, [state, code, setHostCode]);

  async function hostAction(id: string, run: () => Promise<{ ok: boolean; error?: string }>) {
    setBusy(id);
    setError(null);
    const r = await run();
    setBusy(null);
    if (!r.ok)
      setError(
        r.error === "rate_limited"
          ? "Too fast — try again in a moment"
          : "That didn't work — try again",
      );
    void feed.refresh();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Couldn't copy — long-press the link instead");
    }
  }

  if (feed.error === "not_found") return <p className="text-muted-foreground">Room not found.</p>;
  if (!state)
    return (
      <div role="status" className="grid place-items-center py-10">
        <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Loading room" />
      </div>
    );
  if (!state.viewer.isHost)
    return (
      <p className="text-muted-foreground">
        Only the host can manage this room.{" "}
        <Link className="text-accent underline" href={`/room/${code}`}>
          Join as a guest
        </Link>
      </p>
    );

  const queue = state.requests.filter((r) => r.status === "PENDING" || r.status === "APPROVED");
  const rejected = state.requests.filter((r) => r.status === "REJECTED");
  const played = state.requests.filter((r) => r.status === "PLAYED");
  const shown = compact ? queue.slice(0, 4) : queue;
  const upcomingIds = new Set(playerQueue.slice(playerIndex + 1).map((s) => s.id));

  return (
    <div className={cn("space-y-4", compact && "space-y-3")}>
      {open && <NowPlayingSync code={code} refresh={feed.refresh} />}

      <div
        className={cn(
          "flex gap-4",
          compact ? "items-center" : "flex-col sm:flex-row sm:items-start",
        )}
      >
        {open && <RoomQr url={joinUrl} className={compact ? "w-28" : "w-48 sm:w-56"} />}
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-xs tracking-widest text-neon-cyan uppercase">
            {open ? "Scan to request songs" : "Room ended"}
          </p>
          <p
            className={cn("font-display tracking-[0.2em]", compact ? "text-3xl" : "text-5xl")}
            aria-label={`Room code ${code.split("").join(" ")}`}
          >
            {formatCode(code)}
          </p>
          {open && (
            <>
              <p className="truncate text-sm text-muted-foreground">
                {joinUrl.replace(/^https?:\/\//, "")}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => void copy()}>
                  {copied ? <Check aria-hidden /> : <Copy aria-hidden />}{" "}
                  {copied ? "Copied" : "Copy link"}
                </Button>
                {!compact && typeof navigator !== "undefined" && "share" in navigator && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void navigator
                        .share({
                          title: state.room.title,
                          text: "Request songs for the party",
                          url: joinUrl,
                        })
                        .catch(() => undefined)
                    }
                  >
                    <Share2 aria-hidden /> Share
                  </Button>
                )}
                {compact ? (
                  <Button size="sm" variant="ghost" asChild>
                    <Link href={`/room/${code}/host`}>Host view</Link>
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy === "end"}
                    onClick={() => {
                      if (confirm("End this party room? Guests won't be able to request any more."))
                        void hostAction("end", () => endRoom({ code }));
                    }}
                  >
                    <Power aria-hidden /> End room
                  </Button>
                )}
              </div>
            </>
          )}
          <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Wifi aria-hidden className={cn("size-3.5", feed.live && "text-neon-cyan")} />
            {feed.live ? "Live" : "Auto-updating"} · {queue.length} waiting
          </p>
        </div>
      </div>

      <p aria-live="polite" className="text-sm text-destructive empty:hidden">
        {error}
      </p>

      {open && (
        <section aria-label="Song requests">
          {!compact && <h2 className="mb-2 text-2xl">Requests</h2>}
          {queue.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No requests yet. Put the QR code on a screen or share the link.
            </p>
          ) : (
            <ol className="space-y-2">
              {shown.map((r) => (
                <HostRow
                  key={r.id}
                  r={r}
                  compact={compact}
                  busy={busy === r.id}
                  queued={upcomingIds.has(r.song.id)}
                  onPlayNext={() => playNext(r.song)}
                  onStatus={(status) =>
                    void hostAction(r.id, () =>
                      updateRequestStatus({ code, requestId: r.id, status }),
                    )
                  }
                />
              ))}
            </ol>
          )}
          {compact && queue.length > shown.length && (
            <p className="mt-2 text-xs text-muted-foreground">
              +{queue.length - shown.length} more in host view
            </p>
          )}
        </section>
      )}

      {!compact && rejected.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm text-muted-foreground">
            Skipped ({rejected.length})
          </summary>
          <ul className="mt-2 space-y-2">
            {rejected.map((r) => (
              <li key={r.id} className="flex items-center gap-3 opacity-70">
                <SongLine song={r.song} sub={`asked by ${r.guestName}`} className="flex-1" />
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy === r.id}
                  onClick={() =>
                    void hostAction(r.id, () =>
                      updateRequestStatus({ code, requestId: r.id, status: "PENDING" }),
                    )
                  }
                >
                  <Undo2 aria-hidden /> Undo
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}

      {!compact && played.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm text-muted-foreground">
            Played ({played.length})
          </summary>
          <ul className="mt-2 space-y-2 opacity-70">
            {played.map((r) => (
              <li key={r.id}>
                <SongLine song={r.song} sub={`asked by ${r.guestName}`} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function HostRow({
  r,
  compact,
  busy,
  queued,
  onPlayNext,
  onStatus,
}: {
  r: RoomRequestDto;
  compact: boolean;
  busy: boolean;
  queued: boolean;
  onPlayNext: () => void;
  onStatus: (s: "PENDING" | "APPROVED" | "REJECTED") => void;
}) {
  const approved = r.status === "APPROVED";
  return (
    <li
      className={cn(
        "flex items-center gap-2 rounded-xl border border-border bg-card/60 p-2",
        approved && "border-neon-cyan/50",
      )}
    >
      <span
        className="flex w-9 shrink-0 flex-col items-center text-sm font-semibold tabular-nums"
        title={`${r.votes} votes`}
      >
        <ChevronUp className="size-4 text-neon-pink" aria-hidden />
        {r.votes}
        <span className="sr-only"> votes</span>
      </span>
      <SongLine className="flex-1" song={r.song} sub={`asked by ${r.guestName}`} />
      <div className="flex shrink-0 items-center gap-1">
        <Button
          size="sm"
          variant={queued ? "outline" : "accent"}
          disabled={!r.song.youtubeId || busy}
          title={
            r.song.youtubeId ? "Play right after the current song" : "No official video linked yet"
          }
          onClick={onPlayNext}
        >
          {queued ? <Check aria-hidden /> : <ListPlus aria-hidden />}
          {compact ? null : queued ? "Queued" : "Play next"}
          <span className="sr-only">
            {compact ? (queued ? "Queued" : "Play next") : ""}: {r.song.title}
          </span>
        </Button>
        {!compact && (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            aria-pressed={approved}
            title={approved ? "Back to pending" : "Mark as coming up — guests see “DJ approved”"}
            onClick={() => onStatus(approved ? "PENDING" : "APPROVED")}
          >
            <Check aria-hidden className={approved ? "text-neon-cyan" : undefined} />
            <span className="sr-only">
              {approved ? "Unapprove" : "Approve"} {r.song.title}
            </span>
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          disabled={busy}
          title="Skip this request"
          onClick={() => onStatus("REJECTED")}
        >
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : <SkipForward aria-hidden />}
          <span className="sr-only">Skip {r.song.title}</span>
        </Button>
      </div>
    </li>
  );
}

/**
 * Tells guests what's playing. Reports only once a song is actually playing (not when a
 * restored queue loads paused), and marks a matching request as played.
 */
function NowPlayingSync({ code, refresh }: { code: string; refresh: RoomFeed["refresh"] }) {
  const songId = useCurrentSongId();
  const playing = usePlayer((s) => s.status === "playing");
  const sent = useRef<string | null>(null);

  useEffect(() => {
    if (!songId || !playing || sent.current === songId) return;
    const t = setTimeout(() => {
      sent.current = songId;
      void reportNowPlaying({ code, songId }).then((r) => {
        if (!r.ok) sent.current = null;
        else void refresh();
      });
    }, 1500);
    return () => clearTimeout(t);
  }, [songId, playing, code, refresh]);

  return null;
}
