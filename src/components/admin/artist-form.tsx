"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { deleteArtistAction, saveArtistAction } from "@/app/actions/admin/catalog";
import { slugify } from "@/lib/admin/parse";
import type { ArtistInput } from "@/lib/admin/schemas";
import {
  Field,
  SaveBar,
  Section,
  errProps,
  inputClass,
  textareaClass,
  useAdminSubmit,
} from "./form-kit";

type ArtistState = Omit<ArtistInput, "image"> & { image: string };

export function ArtistForm({ artist }: { artist: (ArtistState & { id: string }) | null }) {
  const router = useRouter();
  const [a, setA] = useState<ArtistState>(
    artist ?? { name: "", slug: "", bio: "", image: "", genres: [] },
  );
  const [slugTouched, setSlugTouched] = useState(Boolean(artist));
  const [genresText, setGenresText] = useState(a.genres.join(", "));
  const { run, pending, errors, message } = useAdminSubmit();

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        const payload = {
          ...a,
          genres: genresText
            .split(",")
            .map((g) => g.trim())
            .filter(Boolean),
        };
        run(() => saveArtistAction({ id: artist?.id ?? null, artist: payload }), {
          onOk: (d) => !artist && router.replace(`/admin/artists/${d.id}`),
        });
      }}
    >
      <Section title="Artist">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="name" error={errors.name}>
            <input
              {...errProps("name", errors.name)}
              required
              value={a.name}
              onChange={(e) =>
                setA((p) => ({
                  ...p,
                  name: e.target.value,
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
            hint={`/artist/${a.slug || "…"}`}
          >
            <input
              {...errProps("slug", errors.slug)}
              required
              value={a.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setA((p) => ({ ...p, slug: e.target.value }));
              }}
              className={inputClass}
            />
          </Field>
          <Field
            label="Image URL"
            htmlFor="image"
            error={errors.image}
            hint="https on i.ytimg.com, img.youtube.com or lh3.googleusercontent.com"
          >
            <input
              {...errProps("image", errors.image)}
              value={a.image}
              onChange={(e) => setA((p) => ({ ...p, image: e.target.value }))}
              className={inputClass}
            />
          </Field>
          <Field
            label="Genres (comma separated)"
            htmlFor="genres"
            error={errors.genres}
            hint="Shown on the artist page, e.g. Punjabi pop, Bhangra"
          >
            <input
              id="genres"
              value={genresText}
              onChange={(e) => setGenresText(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="Bio" htmlFor="bio" error={errors.bio}>
          <textarea
            {...errProps("bio", errors.bio)}
            value={a.bio}
            onChange={(e) => setA((p) => ({ ...p, bio: e.target.value }))}
            maxLength={2000}
            className={textareaClass}
          />
        </Field>
      </Section>
      <SaveBar
        pending={pending}
        message={message}
        saveLabel={artist ? "Save artist" : "Create artist"}
        onDelete={
          artist
            ? () =>
                confirm(`Delete ${artist.name}?`) &&
                run(() => deleteArtistAction({ id: artist.id }), {
                  onOk: () => router.replace("/admin/artists"),
                  okMessage: "Deleted",
                })
            : undefined
        }
      />
    </form>
  );
}
