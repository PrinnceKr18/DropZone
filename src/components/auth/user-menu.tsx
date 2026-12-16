"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";

import { useMe } from "@/stores/me";

/** Header account control. Also loads the user's likes/saves/follows for the whole app. */
export function UserMenu() {
  const status = useMe((s) => s.status);
  const user = useMe((s) => s.user);
  const load = useMe((s) => s.load);
  useEffect(() => void load(), [load]);

  if (status !== "ready") return <span className="size-9" aria-hidden />;
  if (!user) {
    return (
      <Link
        href="/signin"
        className="rounded-full border border-border px-4 py-1.5 text-sm font-semibold hover:border-neon-pink hover:text-neon-pink"
      >
        Sign in
      </Link>
    );
  }
  const initial = (user.name ?? user.email ?? "?").charAt(0).toUpperCase();
  return (
    <div className="flex items-center gap-2">
      {user.role === "ADMIN" && (
        <Link
          href="/admin"
          className="rounded-full border border-border px-3 py-1 text-xs font-semibold tracking-wider uppercase hover:border-neon-cyan hover:text-neon-cyan"
        >
          Admin
        </Link>
      )}
      <Link
        href="/me"
        aria-label="Your library"
        title={user.name ?? user.email ?? "Your library"}
        className="block rounded-full ring-2 ring-transparent hover:ring-neon-pink"
      >
        {user.image ? (
          <Image
            src={user.image}
            alt=""
            width={36}
            height={36}
            className="size-9 rounded-full object-cover"
          />
        ) : (
          <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-neon-pink to-neon-cyan font-bold text-ink">
            {initial}
          </span>
        )}
      </Link>
    </div>
  );
}
