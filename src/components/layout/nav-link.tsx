"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

type Props = {
  href: string;
  children: React.ReactNode;
  variant: "top" | "tab";
  className?: string;
};

export function NavLink({ href, children, variant, className }: Props) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        variant === "top" &&
          "rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
        variant === "top" && active && "bg-secondary text-foreground",
        variant === "tab" &&
          "flex flex-1 flex-col items-center justify-center gap-1 text-[0.7rem] font-medium text-muted-foreground",
        variant === "tab" && active && "text-neon-pink",
        className,
      )}
    >
      {children}
    </Link>
  );
}
