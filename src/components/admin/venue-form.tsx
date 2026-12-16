"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { deleteVenueAction, saveVenueAction } from "@/app/actions/admin/concerts";
import { VENUE_TYPES } from "@/lib/admin/schemas";
import { CITIES } from "@/lib/concerts/cities";
import { Field, SaveBar, Section, errProps, inputClass, useAdminSubmit } from "./form-kit";

export type VenueState = {
  name: string;
  city: string;
  address: string;
  lat: number | null;
  lng: number | null;
  capacity: number | null;
  type: (typeof VENUE_TYPES)[number];
};

const TYPE_LABELS: Record<VenueState["type"], string> = {
  STADIUM: "Stadium",
  ARENA: "Arena",
  CLUB: "Club",
  COLLEGE_FEST: "College fest",
  OPEN_AIR: "Open air",
};

export function VenueForm({ venue }: { venue: (VenueState & { id: string }) | null }) {
  const router = useRouter();
  const [v, setV] = useState<VenueState>(
    venue ?? {
      name: "",
      city: CITIES[0]!.name,
      address: "",
      lat: null,
      lng: null,
      capacity: null,
      type: "ARENA",
    },
  );
  const { run, pending, errors, message } = useAdminSubmit();
  const set = <K extends keyof VenueState>(k: K, val: VenueState[K]) =>
    setV((p) => ({ ...p, [k]: val }));
  const n = (s: string) => (s.trim() === "" ? null : Number(s));

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveVenueAction({ id: venue?.id ?? null, venue: v }), {
          onOk: (d) => !venue && router.replace(`/admin/venues/${d.id}`),
        });
      }}
    >
      <Section title="Venue">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="name" error={errors.name}>
            <input
              {...errProps("name", errors.name)}
              required
              value={v.name}
              onChange={(e) => set("name", e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field
            label="City"
            htmlFor="city"
            error={errors.city}
            hint="Only cities with concert pages are listed"
          >
            <select
              {...errProps("city", errors.city)}
              value={v.city}
              onChange={(e) => set("city", e.target.value)}
              className={inputClass}
            >
              {CITIES.map((c) => (
                <option key={c.slug} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Address" htmlFor="address" error={errors.address} className="sm:col-span-2">
            <input
              {...errProps("address", errors.address)}
              required
              value={v.address}
              onChange={(e) => set("address", e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field
            label="Latitude"
            htmlFor="lat"
            error={errors.lat}
            hint="From Google Maps: right-click the venue → copy coordinates"
          >
            <input
              {...errProps("lat", errors.lat)}
              required
              type="number"
              step="any"
              value={v.lat ?? ""}
              onChange={(e) => set("lat", n(e.target.value))}
              className={inputClass}
            />
          </Field>
          <Field label="Longitude" htmlFor="lng" error={errors.lng}>
            <input
              {...errProps("lng", errors.lng)}
              required
              type="number"
              step="any"
              value={v.lng ?? ""}
              onChange={(e) => set("lng", n(e.target.value))}
              className={inputClass}
            />
          </Field>
          <Field label="Type" htmlFor="type">
            <select
              id="type"
              value={v.type}
              onChange={(e) => set("type", e.target.value as VenueState["type"])}
              className={inputClass}
            >
              {VENUE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Capacity (optional)" htmlFor="capacity" error={errors.capacity}>
            <input
              {...errProps("capacity", errors.capacity)}
              type="number"
              min={1}
              value={v.capacity ?? ""}
              onChange={(e) => set("capacity", n(e.target.value))}
              className={inputClass}
            />
          </Field>
        </div>
      </Section>
      <SaveBar
        pending={pending}
        message={message}
        saveLabel={venue ? "Save venue" : "Create venue"}
        onDelete={
          venue
            ? () =>
                confirm(`Delete ${venue.name}?`) &&
                run(() => deleteVenueAction({ id: venue.id }), {
                  onOk: () => router.replace("/admin/venues"),
                  okMessage: "Deleted",
                })
            : undefined
        }
      />
    </form>
  );
}
