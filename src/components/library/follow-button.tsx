"use client";

import { BellPlus, BellRing } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useMe } from "@/stores/me";

type Props = ({ artistId: string; city?: never } | { city: string; artistId?: never }) & {
  name: string;
  size?: "sm" | "default" | "lg";
};

/** "Notify me": follow an artist or a city to get an email when a new concert is added. */
export function FollowButton({ artistId, city, name, size = "default" }: Props) {
  const following = useMe((s) => Boolean(artistId ? s.artists[artistId] : s.cities[city!]));
  const toggleArtist = useMe((s) => s.toggleFollowArtist);
  const toggleCity = useMe((s) => s.toggleFollowCity);
  return (
    <Button
      variant="outline"
      size={size}
      aria-pressed={following}
      title={
        following ? `Stop concert alerts for ${name}` : `Email me when ${name} has a new concert`
      }
      onClick={() => void (artistId ? toggleArtist(artistId) : toggleCity(city!))}
    >
      {following ? <BellRing aria-hidden className="text-neon-cyan" /> : <BellPlus aria-hidden />}
      {following ? `Following ${name}` : `Notify me · ${name}`}
    </Button>
  );
}
