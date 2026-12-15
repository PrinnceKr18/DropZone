import { cn } from "@/lib/utils";

/** Decorative animated equaliser bars (motion disabled via prefers-reduced-motion in globals.css). */
export function Equalizer({ bars = 5, className }: { bars?: number; className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex h-6 items-end gap-[3px]", className)}>
      {Array.from({ length: bars }, (_, i) => (
        <span
          key={i}
          className="w-1 origin-bottom animate-eq rounded-full bg-current"
          style={{ height: "100%", animationDelay: `${(i * 137) % 600}ms` }}
        />
      ))}
    </span>
  );
}
