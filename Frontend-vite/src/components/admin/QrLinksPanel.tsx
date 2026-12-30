import { useCallback, useEffect, useRef, useState } from "react";
import * as QRCode from "qrcode";
import { apiJson } from "@/lib/adminFetch";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Field, Input } from "@/components/ui/Field";

type QrLink = { id: string; label: string; code: string; url: string; active: boolean; scans: number; lastScanAt: string | null; createdAt: string | null };

const LOGO = "/Images/logo/Log.png";
const json = { "Content-Type": "application/json" };

/** What a scan of this code opens first: an address of ours, which then sends the scanner to the saved link (so the link can change later). */
const scanUrl = (code: string) => new URL(`${__API_URL__}/qr/go/${code}`, window.location.origin).href;

let logoImage: Promise<HTMLImageElement> | null = null;
function loadLogo() {
  logoImage ??= new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("logo"));
    img.src = LOGO;
  });
  return logoImage;
}

/**
 * Draws the QR for `value` on a canvas with the SingAdvisor logo on a white plate in the middle. Error correction is set to the highest level
 * ("H", about 30% can be unreadable) and the plate is kept small, so phones still read it.
 */
async function drawQr(canvas: HTMLCanvasElement, value: string, size: number) {
  await QRCode.toCanvas(canvas, value, { errorCorrectionLevel: "H", margin: 2, width: size, color: { dark: "#0b1220", light: "#ffffff" } });
  try {
    const logo = await loadLogo();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const boxW = size * 0.36; // the logo's width, as a share of the whole code
    const boxH = boxW * (logo.naturalHeight / logo.naturalWidth);
    const pad = size * 0.025;
    const w = boxW + pad * 2, h = boxH + pad * 2;
    const x = (size - w) / 2, y = (size - h) / 2, r = Math.min(w, h) * 0.22;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    ctx.fill();
    ctx.drawImage(logo, x + pad, y + pad, boxW, boxH);
  } catch {
    /* a code without the logo still scans */
  }
}

function QrCanvas({ value, size, label }: { value: string; size: number; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) void drawQr(ref.current, value, size); }, [value, size]);
  return <canvas ref={ref} width={size} height={size} role="img" aria-label={label} className="rounded-lg border border-[var(--border-subtle)] bg-white" style={{ width: size > 200 ? 200 : size, height: size > 200 ? 200 : size }} />;
}

async function downloadPng(link: QrLink) {
  const canvas = document.createElement("canvas");
  await drawQr(canvas, scanUrl(link.code), 1024); // large enough to print
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `${(link.label || "singadvisor-qr").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "qr"}-${link.code}.png`;
  a.click();
}

/** Settings → Sharing: paste a link, get a QR code with the SingAdvisor logo in the middle. The link can be changed later without reprinting the code. */
export function QrLinksPanel({ onMessage, onError }: { onMessage: (m: string) => void; onError: (m: string) => void }) {
  const [links, setLinks] = useState<QrLink[] | null>(null);
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ id: string; url: string; label: string } | null>(null);

  const load = useCallback(async () => {
    try { setLinks(await apiJson<QrLink[]>("/qr", { admin: true })); } catch (e) { setLinks([]); onError((e as Error).message); }
  }, [onError]);
  useEffect(() => { void load(); }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const made = await apiJson<QrLink>("/qr", { admin: true, method: "POST", headers: json, body: JSON.stringify({ url: url.trim(), label: label.trim() || undefined }) });
      setUrl(""); setLabel(""); await load(); onMessage("QR code created. Download it below.");
      void made;
    } catch (err) { onError((err as Error).message); } finally { setBusy(false); }
  }
  async function patch(id: string, body: object, done: string) {
    try { await apiJson(`/qr/${id}`, { admin: true, method: "PATCH", headers: json, body: JSON.stringify(body) }); await load(); onMessage(done); } catch (err) { onError((err as Error).message); }
  }
  async function remove(l: QrLink) {
    if (!window.confirm(`Delete "${l.label || l.url}"? Printed copies of this code will stop working.`)) return;
    try { await apiJson(`/qr/${l.id}`, { admin: true, method: "DELETE" }); await load(); onMessage("QR code deleted."); } catch (err) { onError((err as Error).message); }
  }
  async function copy(l: QrLink) {
    try { await navigator.clipboard.writeText(scanUrl(l.code)); onMessage("Short link copied."); } catch { onError("Could not copy. Select the link and copy it by hand."); }
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={create} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <Field label="Link" htmlFor="qr-url" hint="Paste the page the code should open, e.g. https://singadvisor.com/events" required>
            <Input id="qr-url" type="url" required placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
          </Field>
          <Field label="Name (optional)" htmlFor="qr-label" hint="Only you see this, to tell codes apart">
            <Input id="qr-label" maxLength={120} placeholder="Careers poster" value={label} onChange={(e) => setLabel(e.target.value)} />
          </Field>
        </div>
        {/^https?:\/\/\S+/i.test(url.trim()) && (
          <p className="text-xs text-[var(--text-muted)]">The code is made when you press Create. Scanners open a short SingAdvisor address that forwards to your link, which is what lets you change the link later.</p>
        )}
        <div><Button type="submit" disabled={busy || !url.trim()}>{busy ? "Creating…" : "Create QR code"}</Button></div>
      </form>

      <div>
        <h3 className="text-base font-semibold">Your QR codes</h3>
        {links === null ? <p className="mt-2 text-sm text-[var(--text-secondary)]">Loading…</p> : links.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--text-secondary)]">None yet. Paste a link above to make your first one.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-4">
            {links.map((l) => (
              <li key={l.id} className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-[var(--border-subtle)] p-4 sm:flex-row">
                <QrCanvas value={scanUrl(l.code)} size={400} label={`QR code for ${l.label || l.url}`} />
                <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <b className="text-base">{l.label || "Untitled QR code"}</b>
                    {l.active ? <Badge tone="success">on</Badge> : <Badge tone="neutral">off: opens the home page</Badge>}
                    <span className="text-[var(--text-muted)]">{l.scans} scan{l.scans === 1 ? "" : "s"}{l.lastScanAt ? ` · last ${new Date(l.lastScanAt).toLocaleString("en-SG", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Singapore" })}` : ""}</span>
                  </div>
                  {editing?.id === l.id ? (
                    <div className="flex flex-col gap-2">
                      <Input aria-label="Name" maxLength={120} value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} placeholder="Name" />
                      <Input aria-label="Link" type="url" value={editing.url} onChange={(e) => setEditing({ ...editing, url: e.target.value })} />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => { void patch(l.id, { label: editing.label, url: editing.url.trim() }, "Saved. The printed code now opens the new link."); setEditing(null); }}>Save</Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                      </div>
                    </div>
                  ) : (
                    <p className="break-all"><span className="text-[var(--text-muted)]">Opens: </span><a className="underline" href={l.url} target="_blank" rel="noreferrer">{l.url}</a></p>
                  )}
                  <p className="break-all text-xs text-[var(--text-muted)]">Short link in the code: {scanUrl(l.code)}</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => void downloadPng(l)}>Download PNG</Button>
                    <Button size="sm" variant="secondary" onClick={() => void copy(l)}>Copy short link</Button>
                    <Button size="sm" variant="secondary" onClick={() => setEditing({ id: l.id, url: l.url, label: l.label })}>Change link or name</Button>
                    <Button size="sm" variant="secondary" onClick={() => void patch(l.id, { active: !l.active }, l.active ? "Turned off." : "Turned on.")}>{l.active ? "Turn off" : "Turn on"}</Button>
                    <Button size="sm" variant="ghost" onClick={() => void remove(l)}>Delete</Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
