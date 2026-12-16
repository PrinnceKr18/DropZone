import { CsvImporter } from "@/components/admin/csv-importer";
import { AdminHeader } from "@/components/admin/page-header";

export const metadata = { title: "CSV import" };
export const dynamic = "force-dynamic";
// large imports run in one transaction
export const maxDuration = 120;

export default function AdminImportPage() {
  return (
    <>
      <AdminHeader title="CSV import" sub="Add or update many songs at once from a spreadsheet." />
      <CsvImporter />
    </>
  );
}
