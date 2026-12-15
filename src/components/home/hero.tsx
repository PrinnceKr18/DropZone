import Link from "next/link";
import { Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Equalizer } from "./equalizer";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 animate-gradient-pan bg-[linear-gradient(120deg,#ff2e8855,#0b0b10_40%,#22d3ee44_70%,#0b0b10)] bg-[length:200%_200%]"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-t from-background"
      />
      <div className="mx-auto max-w-6xl px-4 pt-16 pb-20 md:pt-28 md:pb-28">
        <p className="flex items-center gap-2 text-sm font-semibold tracking-widest text-neon-cyan uppercase">
          <Equalizer className="text-neon-cyan" /> Non-stop. Hook to hook.
        </p>
        <h1 className="mt-4 text-6xl leading-[0.9] md:text-8xl">
          Bollywood &amp; Punjabi
          <br />
          <span className="text-neon-gradient">party sets</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted-foreground">
          Every song drops straight into its hook and crossfades into the next — like a DJ is on.
          Plus live gigs and DJ nights in your city.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild variant="neon" size="xl">
            <Link href="/songs">
              <Play className="size-5 fill-current" aria-hidden /> Start the party
            </Link>
          </Button>
          <Button asChild variant="outline" size="xl">
            <Link href="/concerts">Concerts near you</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
