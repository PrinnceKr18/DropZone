"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Save, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { AdminResult } from "@/lib/admin/action";
import { cn } from "@/lib/utils";

export const inputClass =
  "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-accent aria-[invalid=true]:border-destructive";
export const textareaClass =
  "min-h-24 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent";

export function Field({
  label,
  htmlFor,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={htmlFor ? `${htmlFor}-error` : undefined} className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

/** aria props tying an input to its Field error. */
export const errProps = (id: string, error?: string) => ({
  id,
  "aria-invalid": Boolean(error) || undefined,
  "aria-describedby": error ? `${id}-error` : undefined,
});

export function Section({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-4 rounded-2xl border border-border bg-card/50 p-5", className)}>
      <h2 className="text-xl">{title}</h2>
      {children}
    </section>
  );
}

type Message = { kind: "ok" | "error"; text: string } | null;

/** Runs an admin server action, tracking pending state, field errors and a status message. */
export function useAdminSubmit() {
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<Message>(null);
  const router = useRouter();

  function run<T>(
    call: () => Promise<AdminResult<T>>,
    opts: { onOk?: (data: T) => void; okMessage?: string | ((data: T) => string) } = {},
  ) {
    startTransition(async () => {
      setMessage(null);
      const r = await call();
      if (r.ok) {
        setErrors({});
        const text =
          typeof opts.okMessage === "function"
            ? opts.okMessage(r.data)
            : (opts.okMessage ?? "Saved");
        setMessage({ kind: "ok", text });
        opts.onOk?.(r.data);
        router.refresh();
      } else {
        setErrors(r.fieldErrors ?? {});
        setMessage({ kind: "error", text: r.error });
      }
    });
  }
  return { run, pending, errors, message };
}

export function SaveBar({
  pending,
  message,
  onDelete,
  deleteLabel = "Delete",
  saveLabel = "Save",
}: {
  pending: boolean;
  message: Message;
  onDelete?: () => void;
  deleteLabel?: string;
  saveLabel?: string;
}) {
  return (
    <div className="sticky bottom-2 z-30 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-background/90 p-3 backdrop-blur">
      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}{" "}
        {saveLabel}
      </Button>
      <p
        role="status"
        aria-live="polite"
        className={cn(
          "flex-1 text-sm",
          message?.kind === "error" ? "text-destructive" : "text-neon-cyan",
        )}
      >
        {message?.text}
      </p>
      {onDelete && (
        <Button
          type="button"
          variant="ghost"
          disabled={pending}
          onClick={onDelete}
          className="text-destructive"
        >
          <Trash2 aria-hidden /> {deleteLabel}
        </Button>
      )}
    </div>
  );
}

/** Toggleable chips for small enum sets (moods, tags, occasions). */
export function ChipSelect<V extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: V; label: string }[];
  value: V[];
  onChange: (v: V[]) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
            className={cn(
              "rounded-full border px-3 py-1 text-sm transition-colors",
              on
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border hover:border-accent",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
