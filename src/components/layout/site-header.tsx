import Link from "next/link";
import { Search } from "lucide-react";

import { UserMenu } from "@/components/auth/user-menu";
import { siteConfig } from "@/lib/site";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {siteConfig.nav.map((item) => (
            <NavLink key={item.href} href={item.href} variant="top">
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/songs"
            aria-label="Search songs"
            className="grid size-10 place-items-center rounded-full hover:bg-secondary"
          >
            <Search className="size-5" aria-hidden />
          </Link>
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
