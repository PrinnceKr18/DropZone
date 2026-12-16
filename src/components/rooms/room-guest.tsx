"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronUp, Loader2, Plus, Radio, Search, Wifi, WifiOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MAX_PENDING_PER_GUEST, cleanGuestName } from "@/lib/rooms/core";
import type { SongRowData } from "@/lib/music/types";
import type { RoomRequestDto } from "@/lib/rooms/types";
import { cn } from "@/lib/utils";
import { SongLine } from "./song-line";
import { useRoomFeed } from "./use-room-feed";

const NAME_KEY = "dropzone-guest-name";

type Notice = { kind: "ok" | "error"; text: string } | null;

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; result?: string };
  if (res.status === 429 && !data.error) data.error = "Slow down a little and try again";
  return { ok: res.ok, data };
}

export function RoomGuest({ code }: { code: string }) {
  const { state, error, live, refresh } = useRoomFeed(code);
  const [name, setName] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const nameId = useId();

  useEffect(() => setName(localStorage.getItem(NAME_KEY) ?? ""), []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const saveName = (v: string) => {
    setName(v);
    localStorage.setItem(NAME_KEY, v);
  };

  async function request(song: SongRowData) {
    const guestName = cleanGuestName(name);
    if (!guestName) {
      setNotice({ kind: "error", text: "Add your name first so the DJ knows who asked" });
      nameRef.current?.focus();
      return;
    }
    setBusy(song.id);
    const { ok, data } = await postJson(`/api/rooms/${code}/requests`, {
      songId: song.id,
      guestName,
    });
    setBusy(null);
    if (!ok) return setNotice({ kind: "error", text: data.error ?? "Couldn't send that request" });
    setNotice({
      kind: "ok",
      text:
        data.result === "requested"
          ? `Requested “${song.title}” 🎉`
          : data.result === "voted"
            ? `“${song.title}” was already requested — your vote was added`
            : `You've already voted for “${song.title}”`,
    });
    void refresh();
  }

  async function vote(r: RoomRequestDto) {
    setBusy(r.id);
    const { ok, data } = await postJson(`/api/rooms/${code}/requests/${r.id}/vote`, {
      vote: !r.voted,
    });
    setBusy(null);
    if (!ok) setNotice({ kind: "error", text: data.error ?? "Couldn't count that vote" });
    void refresh();
  }

  if (error === "not_found")
    return (
      <EmptyState title="Room not found">
        Check the code with your host, or{" "}
        <Link href="/room" className="text-accent underline">
          enter it again
        </Link>
        .
      </EmptyState>
    );
  if (!state)
    return (
      <div className="grid place-items-center py-24" role="status">
        <Loader2 className="size-8 animate-spin text-muted-foreground" aria-label="Loading room" />
      </div>
    );

  const { room, requests, viewer } = state;
  const queue = requests.filter((r) => r.status === "PENDING" || r.status === "APPROVED");
  const played = requests.filter((r) => r.status === "PLAYED");
  const requestedIds = new Map(requests.map((r) => [r.song.id, r]));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm tracking-widest text-neon-cyan uppercase">
            Party room · {room.code}
          </p>
          <h1 className="text-4xl md:text-5xl">{room.title}</h1>
          {room.hostName && <p className="text-muted-foreground">Hosted by {room.hostName}</p>}
        </div>
        <span
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
          title={live ? "Live updates" : "Updating every few seconds"}
        >
          {error === "network" ? (
            <>
              <WifiOff className="size-3.5 text-destructive" aria-hidden /> Reconnecting…
            </>
          ) : (
            <>
              <Wifi className={cn("size-3.5", live && "text-neon-cyan")} aria-hidden />
              {live ? "Live" : "Auto-updating"}
            </>
          )}
        </span>
      </header>

      {!room.open ? (
        <EmptyState title="This party has ended">
          Thanks for dancing. See you at the next one!
        </EmptyState>
      ) : (
        <>
          {room.nowPlaying && (
            <section
              aria-label="Now playing"
              className="rounded-2xl border border-border bg-card/70 p-4"
            >
              <p className="mb-2 inline-flex items-center gap-1.5 text-xs tracking-widest text-neon-pink uppercase">
                <Radio className="size-3.5 animate-pulse" aria-hidden /> Now playing
              </p>
              <SongLine song={room.nowPlaying} />
            </section>
          )}

          <section aria-labelledby="request-heading" className="space-y-3">
            <h2 id="request-heading" className="text-2xl">
              Request a song
            </h2>
            <div>
              <label htmlFor={nameId} className="text-sm text-muted-foreground">
                Your name (shown next to your requests)
              </label>
              <input
                id={nameId}
                ref={nameRef}
                value={name}
                onChange={(e) => saveName(e.target.value)}
                maxLength={20}
                autoComplete="nickname"
                placeholder="e.g. Simran"
                className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 outline-none focus:border-accent"
              />
            </div>
            <SongSearch
              busyId={busy}
              requested={requestedIds}
              onRequest={(s) => void request(s)}
              disabled={viewer.pendingCount >= MAX_PENDING_PER_GUEST}
            />
            {viewer.pendingCount >= MAX_PENDING_PER_GUEST && (
              <p className="text-sm text-muted-foreground">
                You have {MAX_PENDING_PER_GUEST} requests waiting. Vote for other songs until one
                plays.
              </p>
            )}
          </section>

          <p aria-live="polite" className="min-h-6 text-sm">
            {notice && (
              <span className={notice.kind === "error" ? "text-destructive" : "text-neon-cyan"}>
                {notice.text}
              </span>
            )}
          </p>

          <section aria-labelledby="queue-heading">
            <h2 id="queue-heading" className="text-2xl">
              Up next <span className="text-base text-muted-foreground">({queue.length})</span>
            </h2>
            {queue.length === 0 ? (
              <p className="mt-2 text-muted-foreground">No requests yet. Be the first!</p>
            ) : (
              <ol className="mt-3 space-y-2">
                {queue.map((r) => (
                  <li
                    key={r.id}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border border-border bg-card/50 p-2 pr-3",
                      r.status === "APPROVED" && "border-neon-cyan/50",
                    )}
                  >
                    <SongLine
                      className="flex-1"
                      song={r.song}
                      sub={
                        <>
                          {r.mine ? "you asked" : `asked by ${r.guestName}`}
                          {r.status === "APPROVED" && (
                            <span className="ml-1 text-neon-cyan">· DJ approved</span>
                          )}
                        </>
                      }
                    />
                    <button
                      type="button"
                      onClick={() => void vote(r)}
                      disabled={busy === r.id}
                      aria-pressed={r.voted}
                      aria-label={`${r.voted ? "Remove your vote for" : "Vote for"} ${r.song.title} (${r.votes} votes)`}
                      className={cn(
                        "flex min-w-14 flex-col items-center rounded-lg px-2 py-1 transition-colors",
                        r.voted
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary hover:bg-secondary/70",
                      )}
                    >
                      <ChevronUp className="size-5" aria-hidden />
                      <span className="text-sm font-semibold tabular-nums">{r.votes}</span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {played.length > 0 && (
            <section aria-labelledby="played-heading">
              <h2 id="played-heading" className="text-xl text-muted-foreground">
                Played
              </h2>
              <ul className="mt-2 space-y-2 opacity-70">
                {played.map((r) => (
                  <li key={r.id}>
                    <SongLine song={r.song} sub={`asked by ${r.guestName}`} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function SongSearch({
  onRequest,
  busyId,
  requested,
  disabled,
}: {
  onRequest: (s: SongRowData) => void;
  busyId: string | null;
  requested: Map<string, RoomRequestDto>;
  disabled: boolean;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SongRowData[]>([]);
  const [loading, setLoading] = useState(false);
  const searchId = useId();

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      fetch(`/api/songs?${new URLSearchParams({ q: term, limit: "8" })}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : { songs: [] }))
        .then((d: { songs: SongRowData[] }) => setResults(d.songs))
        .catch(() => undefined)
        .finally(() => setLoading(false));
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  return (
    <div>
      <label htmlFor={searchId} className="sr-only">
        Search songs
      </label>
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          id={searchId}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search a song, artist or movie"
          className="h-12 w-full rounded-xl border border-border bg-background pr-10 pl-11 outline-none focus:border-accent"
        />
        {loading && (
          <Loader2
            aria-hidden
            className="absolute top-1/2 right-4 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
          />
        )}
      </div>
      {results.length > 0 && (
        <ul className="mt-2 divide-y divide-border rounded-xl border border-border bg-card/70">
          {results.map((s) => {
            const existing = requested.get(s.id);
            const label = !existing
              ? "Request"
              : existing.status === "PLAYED"
                ? "Played"
                : existing.status === "REJECTED"
                  ? "Skipped"
                  : existing.voted
                    ? "Voted"
                    : "Vote";
            const blocked =
              existing?.status === "PLAYED" ||
              existing?.status === "REJECTED" ||
              Boolean(existing?.voted) ||
              (!existing && disabled);
            return (
              <li key={s.id} className="flex items-center gap-3 p-2 pr-3">
                <SongLine song={s} className="flex-1" />
                <Button
                  size="sm"
                  variant={existing ? "outline" : "default"}
                  disabled={blocked || busyId === s.id}
                  onClick={() => onRequest(s)}
                  aria-label={`${label}: ${s.title}`}
                >
                  {busyId === s.id ? (
                    <Loader2 className="animate-spin" aria-hidden />
                  ) : !existing ? (
                    <Plus aria-hidden />
                  ) : null}
                  {label}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function EmptyState({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-4xl">{title}</h1>
      <p className="mt-2 text-muted-foreground">{children}</p>
    </div>
  );
}
