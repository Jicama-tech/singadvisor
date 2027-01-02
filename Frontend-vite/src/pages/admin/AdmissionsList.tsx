import { useCallback, useEffect, useState } from "react";
import { apiJson } from "@/lib/adminFetch";
import { AdminEmpty, PageHeading } from "@/components/admin/AdminUI";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { verifyMembershipPayment } from "@/adminActions";
import { formatPrice } from "@/lib/utils";

type Item = {
  trackIds: string[]; examExemptCourseIds: string[]; optionalTestIds: string[];
  id: string; name: string; email: string; phone: string; stage: string; stageLabel: string; submittedAt: string | null; trackNames: string[];
  details: Record<string, string>; answers: Record<string, string>; declineReason: string | null;
  interview: { at: string; durationMin: number; link: string | null; note: string | null } | null;
  history: { action: string; at: string; by: string | null; note: string | null }[];
  membership: { id: string; planName: string; amountCents: number; currency: string; status: string; paymentStatus: string; paymentRef: string | null } | null;
};
type TestRef = { id: string; title: string; kind: string; draft?: boolean };
type Data = { counts: Record<string, number>; trackCourses?: Record<string, { id: string; title: string; tests?: TestRef[] }[]>; items: Item[] };
const KIND_LABEL: Record<string, string> = { test: "Test", exam: "Exam", assignment: "Assignment" };

const ageOn = (dob?: string) => { if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null; const b = new Date(`${dob}T00:00:00`); if (Number.isNaN(b.getTime())) return null; const n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--; return a >= 0 ? a : null; };

const FILTERS = [
  { key: "review", label: "To review" }, { key: "interview", label: "Interview" }, { key: "ready", label: "Ready to pay" },
  { key: "enrolled", label: "Enrolled" }, { key: "declined", label: "Declined" }, { key: "all", label: "All" },
];
const TONE: Record<string, "success" | "accent" | "neutral"> = { enrolled: "success", review: "accent", interview: "accent", ready: "accent", declined: "neutral" };
const post = (path: string, body?: unknown) =>
  apiJson(path, { admin: true, method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });

/** The pipeline for programme applications: review, interview, ready to pay, enrolled. */
export default function AdmissionsList() {
  const [filter, setFilter] = useState("review");
  const [data, setData] = useState<Data | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [form, setForm] = useState<{ at: string; durationMin: string; link: string; note: string }>({ at: "", durationMin: "30", link: "", note: "" });
  const [reason, setReason] = useState("");
  /** the courses ticked as "exam optional", per application (starts from what is saved) */
  const [exempt, setExempt] = useState<Record<string, string[]>>({});
  const picked = (a: Item) => exempt[a.id] ?? a.examExemptCourseIds ?? [];
  const toggle = (a: Item, courseId: string) => setExempt((x) => { const cur = x[a.id] ?? a.examExemptCourseIds ?? []; return { ...x, [a.id]: cur.includes(courseId) ? cur.filter((c) => c !== courseId) : [...cur, courseId] }; });
  /** the single tests / assignments ticked as optional (unticked "mandatory"), per application (starts from what is saved) */
  const [optTests, setOptTests] = useState<Record<string, string[]>>({});
  const pickedTests = (a: Item) => optTests[a.id] ?? a.optionalTestIds ?? [];
  const toggleTest = (a: Item, testId: string) => setOptTests((x) => { const cur = x[a.id] ?? a.optionalTestIds ?? []; return { ...x, [a.id]: cur.includes(testId) ? cur.filter((c) => c !== testId) : [...cur, testId] }; });
  const { confirm, confirmDialog } = useConfirm();

  const load = useCallback(async () => {
    setData(await apiJson<Data>(`/admissions/admin?stage=${filter}`, { admin: true }));
  }, [filter]);
  const [loadError, setLoadError] = useState<string | null>(null);
  useEffect(() => {
    setLoadError(null);
    void load().catch((e) => { setLoadError((e as Error).message || "Could not load the applications."); setData({ counts: {}, items: [] }); });
  }, [load]);

  async function act(id: string, what: string, body?: unknown, done = "Done.") {
    setBusy(id); setMsg(null);
    try { await post(`/admissions/admin/${id}/${what}`, body); setMsg({ ok: true, text: done }); await load(); }
    catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
    finally { setBusy(null); }
  }

  /** Confirming the payment is what starts the membership and enrols the applicant (their courses open). */
  async function confirmPayment(a: Item) {
    const mem = a.membership;
    if (!mem) return;
    const agreed = await confirm({
      title: `Confirm payment for ${a.name}?`,
      message: `This starts the ${mem.planName} membership: the term begins today, their courses open and a welcome email goes out.`,
      detail: `Match ${formatPrice(mem.amountCents, mem.currency)} against reference ${mem.paymentRef ?? "—"} on the bank statement first.`,
      confirmLabel: "Confirm payment",
    });
    if (!agreed) return;
    setBusy(a.id); setMsg(null);
    try { await verifyMembershipPayment(mem.id); setMsg({ ok: true, text: `${a.name} is enrolled and their membership is active.` }); await load(); }
    catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
    finally { setBusy(null); }
  }

  return (
    <div>
      {confirmDialog}
      <PageHeading title="Applications" description="Applicants from the Apply page: review, an optional interview (you can skip it and ask for payment straight away), then they choose a membership and pay. Their courses open when the payment is verified." />
      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button key={f.key} onClick={() => setFilter(f.key)} className={`rounded-full border px-3 py-1 text-sm ${filter === f.key ? "bg-[var(--accent)] text-white border-transparent" : "border-[var(--border-subtle)]"}`}>
            {f.label}{f.key !== "all" && data ? ` (${data.counts[f.key] ?? 0})` : ""}
          </button>
        ))}
      </div>
      {msg && <p role="status" className={`mb-4 text-sm font-medium ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>}
      {loadError && <p role="alert" className="mb-4 rounded-[var(--radius-card)] border border-red-300 p-3 text-sm text-red-600">We could not load the applications: {loadError}</p>}
      {!data ? <p className="text-sm text-[var(--text-secondary)]">Loading…</p> : data.items.length === 0 && !loadError ? <AdminEmpty title="Nothing here" description="No applications at this step." /> : (
        <ul className="flex flex-col gap-3">
          {data.items.map((a) => (
            <li key={a.id} className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] p-4">
              <button className="flex w-full flex-wrap items-center justify-between gap-2 text-left" onClick={() => setOpen(open === a.id ? null : a.id)}>
                <span><span className="font-medium">{a.name}</span> <span className="text-sm text-[var(--text-secondary)]">{a.email} · {a.phone}</span></span>
                <span className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">{(a.trackNames ?? []).join(", ")} <Badge tone={TONE[a.stage] ?? "neutral"}>{a.stageLabel}</Badge></span>
              </button>
              {open === a.id && (
                <div className="mt-4 flex flex-col gap-4 border-t border-[var(--border-subtle)] pt-4 text-sm">
                  <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                    {Object.entries({ ...a.details, why: a.answers?.why, "hours per day": a.answers?.hoursPerDay, availability: a.answers?.availability, restrictions: a.answers?.restrictions, "attended before": a.answers?.prior, "attended details": a.answers?.priorDetails, "interview agreement": a.answers?.consentInterview === "yes" ? "Agreed" : undefined, "PDPA notice": a.answers?.consentPdpa === "yes" ? "Agreed" : undefined, "coupon code": a.answers?.couponOptIn === "yes" ? "Yes, wants one" : a.answers?.couponOptIn === "no" ? "No" : undefined }).filter(([, v]) => v).map(([k, v]) => (
                      <div key={k} className="flex gap-2"><dt className="min-w-28 text-[var(--text-muted)]">{k}</dt><dd>{v}</dd></div>
                    ))}
                  </dl>
                  {a.stage !== "declined" && (() => {
                    const age = ageOn(a.details?.dob);
                    const groups = (a.trackIds ?? []).map((t, i) => ({ name: a.trackNames?.[i] ?? "Track", courses: data.trackCourses?.[t] ?? [] })).filter((g) => g.courses.length);
                    const saved = [...(a.examExemptCourseIds ?? [])].sort().join() + "|" + [...(a.optionalTestIds ?? [])].sort().join(), now = [...picked(a)].sort().join() + "|" + [...pickedTests(a)].sort().join();
                    const choices = { examExemptCourseIds: picked(a), optionalTestIds: pickedTests(a) };
                    return (
                      <div className="flex flex-col gap-3 rounded-[var(--radius-card)] surface-sunken p-3">
                        <p><strong>Age:</strong> {age !== null ? `${age} years` : "not given"} <span className="mx-2 text-[var(--text-muted)]">·</span> <strong>Class:</strong> {a.details?.grade || "not given"}</p>
                        <div>
                          <p className="font-medium">Tests and exams</p>
                          <p className="text-xs text-[var(--text-muted)]">Every test, exam and assignment in each course of the programme is listed. Leave "mandatory" ticked to require it; untick it to make it optional for this student. They can still take an optional one, but it will not hold back a chapter or the certificate. Ticking "all optional" on a course covers everything in it.</p>
                        </div>
                        {groups.length === 0 ? <p className="text-[var(--text-secondary)]">No courses were found for the tracks they applied for.</p> : groups.map((g) => (
                          <fieldset key={g.name} className="flex flex-col gap-1.5">
                            <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">{g.name}</legend>
                            {g.courses.map((c) => (
                              <div key={c.id} className="flex flex-col gap-1">
                                <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" className="accent-[var(--accent)]" checked={picked(a).includes(c.id)} onChange={() => toggle(a, c.id)} /> <span className="font-medium">{c.title}</span> <span className="text-xs text-[var(--text-muted)]">all optional</span></label>
                                {(c.tests ?? []).length === 0 ? <p className="ml-6 text-xs text-[var(--text-muted)]">No tests or assignments in this course yet.</p> : (c.tests ?? []).map((tt) => {
                                  const whole = picked(a).includes(c.id), optional = whole || pickedTests(a).includes(tt.id);
                                  return <label key={tt.id} className={`ml-6 flex items-center gap-2 ${whole ? "opacity-60" : "cursor-pointer"}`}><input type="checkbox" className="accent-[var(--accent)]" disabled={whole} checked={!optional} onChange={() => toggleTest(a, tt.id)} /> <span>{tt.title}</span> <span className="text-xs text-[var(--text-muted)]">{KIND_LABEL[tt.kind] ?? tt.kind}{tt.draft ? " (draft, not yet open to students)" : ""} · {optional ? "optional" : "mandatory"}</span></label>;
                                })}
                              </div>
                            ))}
                          </fieldset>
                        ))}
                        {groups.length > 0 && saved !== now && <div><Button variant="secondary" disabled={busy === a.id} onClick={() => act(a.id, "exemptions", choices, "Test choices saved.")}>Save test choices</Button></div>}
                      </div>
                    );
                  })()}
                  {a.interview && <p><strong>Interview:</strong> {new Date(a.interview.at).toLocaleString("en-SG", { timeZone: "Asia/Singapore", dateStyle: "medium", timeStyle: "short" })}, {a.interview.durationMin} min {a.interview.link && <a className="underline" href={a.interview.link} target="_blank" rel="noreferrer">link</a>}</p>}
                  {a.stage === "review" && <div className="flex gap-2"><Button disabled={busy === a.id} onClick={() => act(a.id, "approve", { examExemptCourseIds: picked(a), optionalTestIds: pickedTests(a) }, "Approved. The applicant was emailed.")}>Approve</Button><Button variant="secondary" disabled={busy === a.id} onClick={() => act(a.id, "ready", { examExemptCourseIds: picked(a), optionalTestIds: pickedTests(a) }, "Approved without an interview: the applicant was told to choose a membership and pay.")}>Approve and skip interview: ask for payment</Button></div>}
                  {a.stage === "interview" && (
                    <div className="flex flex-col gap-3 rounded-[var(--radius-card)] surface-sunken p-3">
                      <p className="font-medium">{a.interview ? "Reschedule the interview" : "Schedule the interview"}</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input type="datetime-local" value={form.at} onChange={(e) => setForm({ ...form, at: e.target.value })} aria-label="Date and time (Singapore)" />
                        <Input type="number" min={5} max={480} value={form.durationMin} onChange={(e) => setForm({ ...form, durationMin: e.target.value })} aria-label="Minutes" />
                        <Input className="sm:col-span-2" placeholder="Meeting link (Google Meet, Zoom...)" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} />
                        <Input className="sm:col-span-2" placeholder="Note for the applicant (optional)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button disabled={busy === a.id || !form.at} onClick={() => act(a.id, "interview", { at: new Date(`${form.at}:00+08:00`).toISOString(), durationMin: Number(form.durationMin), link: form.link || undefined, note: form.note || undefined }, "Interview saved and the applicant was emailed.")}>{a.interview ? "Reschedule" : "Schedule"}</Button>
                        <Button variant="secondary" disabled={busy === a.id} onClick={() => act(a.id, "ready", { examExemptCourseIds: picked(a), optionalTestIds: pickedTests(a) }, "Marked ready: the applicant was told to choose a membership.")}>{a.interview ? "Interview done: ready to pay" : "Skip interview: ask for payment"}</Button>
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">Times are Singapore time.</p>
                    </div>
                  )}
                  {(a.stage === "ready" || a.stage === "enrolled") && (
                    <div className="flex flex-col gap-2 rounded-[var(--radius-card)] surface-sunken p-3">
                      <p className="font-medium">Payment</p>
                      {!a.membership ? (
                        <p className="text-[var(--text-secondary)]">{a.stage === "ready" ? "Waiting for the applicant to choose a membership and pay." : "No membership found for this email."}</p>
                      ) : (
                        <>
                          <p>
                            {a.membership.planName} · {formatPrice(a.membership.amountCents, a.membership.currency)} · reference <strong>{a.membership.paymentRef ?? "—"}</strong>{" "}
                            <Badge tone={a.membership.status === "active" ? "success" : "accent"}>{a.membership.status === "active" ? "Paid, active" : "Awaiting payment"}</Badge>
                          </p>
                          {a.membership.status === "pending" && (
                            <div><Button disabled={busy === a.id} onClick={() => confirmPayment(a)}>{busy === a.id ? "Confirming…" : "Confirm payment"}</Button></div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                  {["review", "interview", "ready"].includes(a.stage) && (
                    <div className="flex flex-col gap-2">
                      <Textarea rows={2} placeholder="Reason, shown to the applicant (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
                      <div><Button variant="secondary" disabled={busy === a.id} onClick={() => act(a.id, "decline", { reason: reason || undefined }, "Declined. The applicant was emailed.")}>Decline</Button></div>
                    </div>
                  )}
                  <ul className="text-xs text-[var(--text-muted)]">{(a.history ?? []).map((h, i) => <li key={i}>{new Date(h.at).toLocaleString("en-SG", { timeZone: "Asia/Singapore" })} · {h.action}{h.by ? ` · ${h.by}` : ""}{h.note ? ` · ${h.note}` : ""}</li>)}</ul>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
