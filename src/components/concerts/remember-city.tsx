"use client";

import { Check, MapPin } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { hydrateCity, useCity } from "@/stores/city";

export function RememberCity({ slug, name }: { slug: string; name: string }) {
  const city = useCity((s) => s.city);
  const setCity = useCity((s) => s.setCity);
  useEffect(hydrateCity, []);
  const isMine = city === slug;
  return (
    <Button variant="outline" onClick={() => setCity(isMine ? null : slug)} aria-pressed={isMine}>
      {isMine ? <Check aria-hidden /> : <MapPin aria-hidden />}
      {isMine ? `${name} is your city` : `Set ${name} as my city`}
    </Button>
  );
}
