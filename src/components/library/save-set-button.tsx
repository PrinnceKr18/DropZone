"use client";

import { Bookmark } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useMe } from "@/stores/me";

export function SaveSetButton({ listId }: { listId: string }) {
  const saved = useMe((s) => Boolean(s.saved[listId]));
  const toggle = useMe((s) => s.toggleSaved);
  return (
    <Button variant="outline" size="xl" aria-pressed={saved} onClick={() => void toggle(listId)}>
      <Bookmark aria-hidden className={saved ? "fill-current text-neon-pink" : undefined} />
      {saved ? "Saved" : "Save set"}
    </Button>
  );
}
