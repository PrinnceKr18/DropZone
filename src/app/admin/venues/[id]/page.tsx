import { notFound } from "next/navigation";

import { AdminHeader } from "@/components/admin/page-header";
import { VenueForm } from "@/components/admin/venue-form";
import { idSchema } from "@/lib/admin/schemas";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

export default async function AdminVenuePage({ params }: Props) {
  const { id } = await params;
  if (id === "new")
    return (
      <>
        <AdminHeader title="New venue" />
        <VenueForm venue={null} />
      </>
    );
  if (!idSchema.safeParse(id).success) notFound();
  const v = await db.venue.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      city: true,
      address: true,
      lat: true,
      lng: true,
      capacity: true,
      type: true,
    },
  });
  if (!v) notFound();
  return (
    <>
      <AdminHeader title={v.name} sub={v.city} />
      <VenueForm key={v.id} venue={v} />
    </>
  );
}
