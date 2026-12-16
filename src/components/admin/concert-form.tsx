"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { deleteConcertAction, saveConcertAction } from "@/app/actions/admin/concerts";
import { slugify } from "@/lib/admin/parse";
import { CONCERT_STATUSES } from "@/lib/admin/schemas";
import { Field, SaveBar, Section, errProps, inputClass } from "./form-kit";
import { useAdminSubmit } from "./form-kit";
import { GenrePicker, OrderedPicker, type GenreNode, type Option } from "./pickers";

export type ConcertState = {
  title: string;
  slug: string;
  startsAt: string; // IST datetime-local
  endsAt: string;
  venueId: string;
  posterUrl: string;
  priceMin: number | null;
  priceMax: number | null;
  ticketUrl: string;
  status: (typeof CONCERT_STATUSES)[number];
  isDemo: boolean;
  artistIds: string[];
  genreIds: string[];
};

const STATUS_LABELS: Record<ConcertState["status"], string> = {
  UPCOMING: "On sale / upcoming",
  FEW_LEFT: "Few tickets left",
  SOLD_OUT: "Sold out",
  CANCELLED: "Cancelled",
};

export function ConcertForm({
  concert,
  options,
}: {
  concert: (ConcertState & { id: string }) | null;
  options: { artists: Option[]; venues: Option[]; genreTree: GenreNode[] };
}) {
  const router = useRouter();
  const [c, setC] = useState<ConcertState>(
    concert ?? {
      title: "",
      slug: "",
      startsAt: "",
      endsAt: "",
      venueId: "",
      posterUrl: "",
      priceMin: null,
      priceMax: null,
      ticketUrl: "",
      status: "UPCOMING",
      isDemo: false,
      artistIds: [],
      genreIds: [],
    },
  );
  const [slugTouched, setSlugTouched] = useState(Boolean(concert));
  const { run, pending, errors, message } = useAdminSubmit();
  const set = <K extends keyof ConcertState>(k: K, v: ConcertState[K]) =>
    setC((p) => ({ ...p, [k]: v }));
  const money = (v: string) => (v.trim() === "" ? null : Number(v));

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveConcertAction({ id: concert?.id ?? null, concert: c }), {
          onOk: (d) => !concert && router.replace(`/admin/concerts/${d.id}`),
        });
      }}
    >
      <Section title="Event">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="title" error={errors.title}>
            <input
              {...errProps("title", errors.title)}
              required
              value={c.title}
              onChange={(e) =>
                setC((p) => ({
                  ...p,
                  title: e.target.value,
                  slug: slugTouched ? p.slug : slugify(e.target.value),
                }))
              }
              className={inputClass}
            />
          </Field>
          <Field
            label="URL slug"
            htmlFor="slug"
            error={errors.slug}
            hint={`/concerts/${c.slug || "…"}`}
          >
            <input
              {...errProps("slug", errors.slug)}
              required
              value={c.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", e.target.value);
              }}
              className={inputClass}
            />
          </Field>
          <Field label="Starts (India time)" htmlFor="startsAt" error={errors.startsAt}>
            <input
              {...errProps("startsAt", errors.startsAt)}
              type="datetime-local"
              required
              value={c.startsAt}
              onChange={(e) => set("startsAt", e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Ends (India time)" htmlFor="endsAt" error={errors.endsAt}>
            <input
              {...errProps("endsAt", errors.endsAt)}
              type="datetime-local"
              required
              value={c.endsAt}
              onChange={(e) => set("endsAt", e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field
            label="Venue"
            htmlFor="venue"
            error={errors.venueId}
            hint={
              <Link className="text-accent" href="/admin/venues/new">
                Add a venue
              </Link>
            }
          >
            <select
              {...errProps("venue", errors.venueId)}
              required
              value={c.venueId}
              onChange={(e) => set("venueId", e.target.value)}
              className={inputClass}
            >
              <option value="">Choose…</option>
              {options.venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} — {v.hint}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status" htmlFor="status">
            <select
              id="status"
              value={c.status}
              onChange={(e) => set("status", e.target.value as ConcertState["status"])}
              className={inputClass}
            >
              {CONCERT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <OrderedPicker
          label="Artists"
          options={options.artists}
          value={c.artistIds}
          onChange={(v) => set("artistIds", v)}
          error={errors.artistIds}
          firstLabel="headliner"
        />
      </Section>

      <Section title="Tickets">
        <p className="text-sm text-muted-foreground">
          DROPZONE never sells tickets. Link to the official seller&apos;s event page (artist,
          promoter or authorised ticketing site).
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field
            label="Official ticket link"
            htmlFor="ticketUrl"
            error={errors.ticketUrl}
            className="sm:col-span-3"
          >
            <input
              {...errProps("ticketUrl", errors.ticketUrl)}
              type="url"
              required
              placeholder="https://…"
              value={c.ticketUrl}
              onChange={(e) => set("ticketUrl", e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Price from (₹)" htmlFor="priceMin" error={errors.priceMin}>
            <input
              {...errProps("priceMin", errors.priceMin)}
              type="number"
              min={0}
              value={c.priceMin ?? ""}
              onChange={(e) => set("priceMin", money(e.target.value))}
              className={inputClass}
            />
          </Field>
          <Field label="Price up to (₹)" htmlFor="priceMax" error={errors.priceMax}>
            <input
              {...errProps("priceMax", errors.priceMax)}
              type="number"
              min={0}
              value={c.priceMax ?? ""}
              onChange={(e) => set("priceMax", money(e.target.value))}
              className={inputClass}
            />
          </Field>
          <Field label="Poster image URL (optional)" htmlFor="poster" error={errors.posterUrl}>
            <input
              {...errProps("poster", errors.posterUrl)}
              value={c.posterUrl}
              onChange={(e) => set("posterUrl", e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={c.isDemo}
            onChange={(e) => set("isDemo", e.target.checked)}
          />
          Demo event (shows a DEMO badge, hidden from search engines, no alert emails)
        </label>
      </Section>

      <Section title="Genres">
        <GenrePicker
          tree={options.genreTree}
          value={c.genreIds}
          onChange={(v) => set("genreIds", v)}
          error={errors.genreIds}
        />
      </Section>

      <SaveBar
        pending={pending}
        message={message}
        saveLabel={concert ? "Save concert" : "Create concert"}
        onDelete={
          concert
            ? () =>
                confirm(`Delete “${concert.title}”?`) &&
                run(() => deleteConcertAction({ id: concert.id }), {
                  onOk: () => router.replace("/admin/concerts"),
                  okMessage: "Deleted",
                })
            : undefined
        }
      />
    </form>
  );
}
