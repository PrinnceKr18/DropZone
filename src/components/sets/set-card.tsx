import Link from "next/link";
import { Disc3 } from "lucide-react";

import type { SetCardData } from "@/lib/music/types";

// Deterministic gradient per set so cards look distinct without cover images.
const gradients = [
  "from-neon-pink/80 via-fuchsia-700/60 to-ink",
  "from-neon-cyan/80 via-sky-700/60 to-ink",
  "from-amber-400/80 via-orange-700/60 to-ink",
  "from-violet-500/80 via-indigo-800/60 to-ink",
  "from-emerald-400/80 via-teal-800/60 to-ink",
];

function pick(slug: string) {
  let h = 0;
  for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return gradients[h % gradients.length];
}

type SetCardProps = Pick<SetCardData, "slug" | "title" | "songCount" | "featuredArtists"> & {
  kind?: SetCardData["kind"];
};

export function SetCard({ set }: { set: SetCardProps }) {
  return (
    <Link
      href={`/songs/${set.slug}`}
      className="group block rounded-xl border border-border bg-card p-1 transition-transform duration-300 hover:-translate-y-1 hover:[transform:perspective(800px)_rotateX(4deg)_rotateY(-4deg)] focus-visible:-translate-y-1"
    >
      <div
        className={`relative flex aspect-[4/3] items-end overflow-hidden rounded-lg bg-gradient-to-br ${pick(set.slug)} p-4`}
      >
        <Disc3
          aria-hidden
          className="absolute -top-6 -right-6 size-32 text-white/10 transition-transform duration-700 group-hover:rotate-180"
        />
        {set.kind === "smart" && (
          <span className="absolute top-3 left-3 rounded-full bg-ink/60 px-2 py-0.5 text-[0.65rem] font-bold tracking-wider uppercase">
            Auto mix
          </span>
        )}
        <h3 className="text-3xl leading-none">{set.title}</h3>
      </div>
      <div className="p-3">
        <p className="text-sm text-muted-foreground">
          {set.songCount} songs
          {set.featuredArtists.length > 0 && <> · {set.featuredArtists.join(", ")}</>}
        </p>
      </div>
    </Link>
  );
}
