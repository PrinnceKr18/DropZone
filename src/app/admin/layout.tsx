import type { Metadata } from "next";
import Link from "next/link";

import { requireAdminPage } from "@/lib/admin/guard";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · DROPZONE admin" },
  robots: { index: false, follow: false },
};

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/songs", label: "Songs" },
  { href: "/admin/artists", label: "Artists" },
  { href: "/admin/sets", label: "Sets" },
  { href: "/admin/concerts", label: "Concerts" },
  { href: "/admin/venues", label: "Venues" },
  { href: "/admin/tags", label: "Bulk tags" },
  { href: "/admin/import", label: "CSV import" },
];

/** Every page under /admin is gated here (and every admin action re-checks on its own). */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:py-10">
      <nav
        aria-label="Admin"
        className="mb-8 flex flex-wrap items-center gap-1 border-b border-border pb-3"
      >
        <span className="mr-3 text-sm tracking-widest text-neon-pink uppercase">Admin</span>
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className="rounded-full px-3 py-1.5 text-sm hover:bg-secondary"
          >
            {n.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
