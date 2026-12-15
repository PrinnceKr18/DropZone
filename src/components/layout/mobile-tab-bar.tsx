import { CalendarDays, Disc3, Home, PartyPopper, Shapes } from "lucide-react";

import { NavLink } from "./nav-link";

const tabs = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/songs", label: "Sets", Icon: Disc3 },
  { href: "/genres", label: "Genres", Icon: Shapes },
  { href: "/concerts", label: "Concerts", Icon: CalendarDays },
  { href: "/room", label: "Room", Icon: PartyPopper },
] as const;

/** Thumb-reachable bottom navigation on phones. The player dock (Phase 3) sits above it. */
export function MobileTabBar() {
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <div className="flex h-[var(--mobile-nav-h)]">
        {tabs.map(({ href, label, Icon }) => (
          <NavLink key={href} href={href} variant="tab">
            <Icon className="size-5" aria-hidden />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
