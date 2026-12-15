import { siteConfig } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border/60">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted-foreground">
        <p className="font-display text-lg tracking-wider text-foreground uppercase">
          {siteConfig.name}
        </p>
        <p className="mt-2 max-w-prose">
          Songs play through embedded official YouTube uploads. We never host audio and never sell
          tickets — ticket links go to the official seller.
        </p>
        <p className="mt-4">
          © {new Date().getFullYear()} {siteConfig.name}
        </p>
      </div>
    </footer>
  );
}
