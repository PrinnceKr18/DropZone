"use client";

import { useState } from "react";
import { Download, FileUp, Loader2, Upload } from "lucide-react";

import {
  previewImportAction,
  runImportAction,
  type ImportPreview,
} from "@/app/actions/admin/import";
import { Button } from "@/components/ui/button";
import { CSV_COLUMNS, CSV_TEMPLATE, MAX_IMPORT_ROWS } from "@/lib/admin/csv-import";
import { cn } from "@/lib/utils";
import { Section, useAdminSubmit } from "./form-kit";

const MAX_BYTES = 1_000_000;

export function CsvImporter() {
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [done, setDone] = useState(false);
  const { run, pending, message } = useAdminSubmit();

  const canImport =
    preview &&
    !preview.fileErrors.length &&
    !preview.counts.error &&
    preview.rows.length > 0 &&
    !done;

  return (
    <div className="space-y-6">
      <Section title="1. Choose a file">
        <p className="text-sm text-muted-foreground">
          UTF-8 CSV, up to {MAX_IMPORT_ROWS} rows. Columns: {CSV_COLUMNS.join(", ")}. Required:
          title, artists, year, language, bpm, duration. Separate several artists / moods / genres
          with <code>|</code>. Artists must already exist (by name or slug); genres and occasions
          are slugs. Existing songs are matched by YouTube id, then by title + year, and updated.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-accent">
            <FileUp className="size-4" aria-hidden /> {fileName ?? "Choose CSV…"}
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setPreview(null);
                setDone(false);
                if (f.size > MAX_BYTES) {
                  setFileName(`${f.name} — too large (1 MB max)`);
                  return setCsv("");
                }
                setFileName(f.name);
                setCsv(await f.text());
              }}
            />
          </label>
          <a
            className="inline-flex items-center gap-1 text-sm text-accent"
            href={`data:text/csv;charset=utf-8,${encodeURIComponent(CSV_TEMPLATE)}`}
            download="dropzone-songs-template.csv"
          >
            <Download className="size-4" aria-hidden /> Template
          </a>
        </div>
      </Section>

      <Section title="2. Check, then import">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={!csv || pending}
            onClick={() =>
              run(() => previewImportAction({ csv }), {
                okMessage: "Preview ready — nothing has been saved yet",
                onOk: (d) => {
                  setPreview(d);
                  setDone(false);
                },
              })
            }
          >
            {pending && !preview ? <Loader2 className="animate-spin" aria-hidden /> : null} Preview
          </Button>
          <Button
            type="button"
            disabled={!canImport || pending}
            onClick={() =>
              run(() => runImportAction({ csv }), {
                okMessage: (d) =>
                  `Imported: ${d.counts.create} created, ${d.counts.update} updated`,
                onOk: () => setDone(true),
              })
            }
          >
            {pending && preview ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <Upload aria-hidden />
            )}{" "}
            Import
          </Button>
          <p
            role="status"
            aria-live="polite"
            className={cn(
              "text-sm",
              message?.kind === "error" ? "text-destructive" : "text-neon-cyan",
            )}
          >
            {message?.text}
          </p>
        </div>

        {preview && (
          <>
            {preview.fileErrors.map((e) => (
              <p key={e} className="text-sm text-destructive">
                {e}
              </p>
            ))}
            {preview.rows.length > 0 && (
              <>
                <p className="text-sm">
                  <strong>{preview.counts.create}</strong> new ·{" "}
                  <strong>{preview.counts.update}</strong> updates ·{" "}
                  <strong className={preview.counts.error ? "text-destructive" : undefined}>
                    {preview.counts.error}
                  </strong>{" "}
                  with errors{" "}
                  {preview.counts.error > 0 && "(the import is all-or-nothing — fix these first)"}
                </p>
                <div className="max-h-[28rem] overflow-y-auto rounded-xl border border-border">
                  <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 bg-card text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-medium">Line</th>
                        <th className="px-3 py-2 font-medium">Title</th>
                        <th className="px-3 py-2 font-medium">Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.rows.map((r) => (
                        <tr key={r.line} className="border-t border-border align-top">
                          <td className="px-3 py-1.5 tabular-nums">{r.line}</td>
                          <td className="px-3 py-1.5">
                            {r.title || <em className="text-muted-foreground">(no title)</em>}
                          </td>
                          <td className="px-3 py-1.5">
                            {r.action === "error" ? (
                              <ul className="list-disc pl-4 text-destructive">
                                {r.errors.map((e) => (
                                  <li key={e}>{e}</li>
                                ))}
                              </ul>
                            ) : (
                              <span
                                className={r.action === "create" ? "text-neon-cyan" : undefined}
                              >
                                {r.action === "create" ? "new song" : "update"}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )}
      </Section>
    </div>
  );
}
