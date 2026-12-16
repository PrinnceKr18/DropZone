"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CODE_LENGTH, normalizeRoomCode } from "@/lib/rooms/core";

export function JoinForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        const code = normalizeRoomCode(value);
        if (!code)
          return setError(`Room codes are ${CODE_LENGTH} letters and numbers, like ABC 234`);
        router.push(`/room/${code}`);
      }}
    >
      <label htmlFor={id} className="text-sm text-muted-foreground">
        Room code
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={12}
          placeholder="ABC 234"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-err` : undefined}
          className="h-12 min-w-0 flex-1 rounded-xl border border-border bg-background px-4 font-display text-2xl tracking-[0.2em] uppercase outline-none focus:border-accent"
        />
        <Button type="submit" size="lg">
          Join <ArrowRight aria-hidden />
        </Button>
      </div>
      {error && (
        <p id={`${id}-err`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
