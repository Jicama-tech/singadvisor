import { useState } from "react";
import { apiJson } from "@/lib/adminFetch";
import { Panel } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/Button";

type Report = { dryRun: boolean; imported: number; alreadyThere: number; problems: { email: string; reason: string }[] };

/**
 * One-off: bring the subscriptions that were sold inside OBIES across as memberships here. The admin picks the export file, previews what
 * would happen (nothing is written), then imports. Safe to repeat: rows already copied are skipped.
 */
export function ObiesImportPanel({ onDone }: { onDone: () => void }) {
  const [rows, setRows] = useState<unknown[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(file?: File) {
    setReport(null); setError(""); setRows(null);
    if (!file) return;
    setFileName(file.name);
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data?.subscriptions)) throw new Error("This is not an OBIES export (no subscriptions in it).");
      setRows(data.subscriptions);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read this file.");
    }
  }

  async function run(dryRun: boolean) {
    if (!rows) return;
    setBusy(true); setError("");
    try {
      const r = await apiJson<Report>("/memberships/admin/import-obies", {
        admin: true, method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rows, dryRun }),
      });
      setReport(r);
      if (!dryRun) onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The import failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <h3 className="text-base font-semibold">Bring in OBIES subscribers</h3>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Students who subscribed inside OBIES become memberships here, with their dates kept as they were. Nothing is emailed to them. First set
        each membership plan&apos;s &ldquo;Unlocks this OBIES plan&rdquo;, so each subscription knows which plan it belongs to.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input type="file" accept="application/json,.json" onChange={(e) => void pick(e.target.files?.[0])} className="text-sm" aria-label="OBIES export file" />
        {rows && <span className="text-sm text-[var(--text-muted)]">{fileName}: {rows.length} subscription{rows.length === 1 ? "" : "s"}</span>}
      </div>
      {rows && (
        <div className="mt-4 flex gap-2">
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => void run(true)}>Preview</Button>
          <Button size="sm" disabled={busy || !report || !report.dryRun || report.imported === 0} onClick={() => void run(false)}>
            Import {report?.dryRun ? report.imported : ""}
          </Button>
        </div>
      )}
      {error && <p className="mt-3 text-sm text-red-600" role="alert">{error}</p>}
      {report && (
        <div className="mt-4 text-sm" role="status">
          <p>
            {report.dryRun ? "Would import" : "Imported"} <strong>{report.imported}</strong>
            {report.alreadyThere > 0 && <>, {report.alreadyThere} already here</>}
            {report.problems.length > 0 && <>, {report.problems.length} to fix</>}.
          </p>
          {report.problems.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-[var(--text-secondary)]">
              {report.problems.map((p, i) => <li key={i}>{p.email}: {p.reason}</li>)}
            </ul>
          )}
        </div>
      )}
    </Panel>
  );
}
