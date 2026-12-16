import Link from "next/link";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

export function AdminHeader({
  title,
  sub,
  newHref,
  newLabel,
  children,
}: {
  title: string;
  sub?: React.ReactNode;
  newHref?: string;
  newLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-4xl">{title}</h1>
        {sub && <p className="mt-1 text-muted-foreground">{sub}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {children}
        {newHref && (
          <Button asChild>
            <Link href={newHref}>
              <Plus aria-hidden /> {newLabel ?? "New"}
            </Link>
          </Button>
        )}
      </div>
    </header>
  );
}

/** Simple ?page= pager for admin tables. */
export function Pager({
  page,
  pages,
  href,
}: {
  page: number;
  pages: number;
  href: (p: number) => string;
}) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center gap-3 text-sm">
      {page > 1 ? (
        <Link className="text-accent" href={href(page - 1)}>
          ← Previous
        </Link>
      ) : (
        <span className="opacity-40">← Previous</span>
      )}
      <span className="text-muted-foreground">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link className="text-accent" href={href(page + 1)}>
          Next →
        </Link>
      ) : (
        <span className="opacity-40">Next →</span>
      )}
    </nav>
  );
}

export const tableClass =
  "w-full text-left text-sm [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:py-2 [&_th]:font-medium [&_th]:text-muted-foreground [&_tbody_tr]:border-t [&_tbody_tr]:border-border [&_tbody_tr:hover]:bg-secondary/40";
