import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { EditablePage } from "@/components/blocks/EditablePage";
import MarketingShell from "@/components/site/MarketingShell";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { PhoneField } from "@/components/ui/PhoneField";
import { GoogleGIcon, GoogleSignInButton, googleSignInConfigured } from "@/components/ui/GoogleSignIn";
import { readGoogleProfile } from "@/lib/googleProfile";
import { apiJson } from "@/lib/adminFetch";
import { MembershipPaymentStep } from "@/components/forms/MembershipPaymentStep";
import type { MembershipPaymentHandle } from "@/actions";
import { formatPrice } from "@/lib/utils";

type Track = { id: string; name: string; /** the classes it is open to; none = everyone */ classes?: string[] };
type Status = {
  trackIds?: string[];
  stage: "review" | "interview" | "ready" | "enrolled" | "declined";
  stageLabel: string;
  trackNames: string[];
  interview: { at: string; durationMin: number; link: string | null; note: string | null } | null;
  declineReason: string | null;
} | null;
type Mine = {
  who: { email: string; name: string };
  application: Status;
  applications?: { trackIds: string[]; trackNames: string[]; stage: string; stageLabel: string }[];
  profile?: { name: string; phone: string; details: Record<string, string>; answers: Record<string, string> } | null;
};

/** The levels offered in the Class dropdown, the youngest age each is open to, and whether a parent or guardian is required (the same rules are checked on the server). */
const CLASS_LEVELS = [
  { name: "Primary (below 6th)", minAge: 9, parent: true },
  { name: "Secondary (up to 10th)", minAge: 12, parent: true },
  { name: "Junior College", minAge: 16, parent: false },
  { name: "Graduate", minAge: 18, parent: false },
];

const STEPS = [
  { key: "application", label: "Application" },
  { key: "review", label: "In review" },
  { key: "interview", label: "Interview" },
  { key: "ready", label: "Payment" },
  { key: "enrolled", label: "Enrolled" },
];

/** The numbered progress line: done steps tick, the current one is outlined. Same look as the student portal's application page. */
function Stepper({ at, finished }: { at: number; finished: boolean }) {
  return (
    <ol className="mt-8 grid rounded-[var(--radius-card)] border border-[var(--border-subtle)] p-4" style={{ gridTemplateColumns: `repeat(${STEPS.length}, minmax(0, 1fr))` }} aria-label="Application progress">
      {STEPS.map((st, i) => {
        const done = finished || i < at;
        const cur = !finished && i === at;
        return (
          <li key={st.key} className="relative flex flex-col items-center gap-1.5 px-0.5 text-center" aria-current={cur ? "step" : undefined}>
            {i < STEPS.length - 1 && <span className={`absolute left-1/2 top-3 h-px w-full ${done ? "bg-[var(--accent)]" : "bg-[var(--border-subtle)]"}`} aria-hidden="true" />}
            <span className={`relative z-10 grid h-6 w-6 place-items-center rounded-full border text-xs ${done ? "border-[var(--accent)] bg-[var(--accent)] text-white" : cur ? "border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)]" : "border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--text-muted)]"}`}>
              {done ? "✓" : i + 1}
            </span>
            <span className={`text-[11px] leading-tight sm:text-xs ${cur ? "font-semibold" : done ? "hidden sm:block" : "hidden text-[var(--text-muted)] sm:block"}`}>{st.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** One box of the form: its own padding, border and shadow, so the form reads as a few clear sections instead of one long strip. */
const CARD = "rounded-[var(--radius-card)] border border-[var(--border-subtle)] surface-raised p-5 shadow-[var(--shadow-soft)] sm:p-7";
const CHECK_ROW = "flex cursor-pointer items-start gap-3 rounded-[var(--radius-card)] border border-[var(--border-subtle)] p-4 text-sm leading-relaxed hover:border-[var(--accent)]";

function Block({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className={CARD}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {hint && <p className="mt-1 text-sm text-[var(--text-secondary)]">{hint}</p>}
      <div className="mt-5 flex flex-col gap-5">{children}</div>
    </section>
  );
}

function post<T>(path: string, body: unknown) {
  return apiJson<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

type Plan = { _id: string; name: string; description: string; priceCents: number; currency: string; durationDays: number; perks: string[]; kind?: "programme" | "plan"; lifetime?: boolean; validity?: string | null };

/** An accepted applicant sees the membership and pays for it right here, on the Apply page. */
function PayForMembership({ who, onEnrolled }: { who: object; onEnrolled: () => void }) {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [planId, setPlanId] = useState("");
  const [handle, setHandle] = useState<MembershipPaymentHandle | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // the programme fee they applied for (price and how long it stays open); the general plans only when no programme has a fee
    void post<Plan[]>("/memberships/apply-options", who).then((p) => { setPlans(p); if (p.length === 1) setPlanId(p[0]._id); }).catch(() => setPlans([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function start() {
    setBusy(true); setError(null);
    try {
      const r = await post<{ membershipId: string; amountCents: number; currency: string; paymentStatus: string; status: string }>("/memberships/apply-start", { ...who, planId });
      if (r.paymentStatus === "unpaid" || r.paymentStatus === "claimed" || r.paymentStatus === "paid" || r.paymentStatus === "not-required") setHandle({ membershipId: r.membershipId, amountCents: r.amountCents, currency: r.currency });
      else setError("Your membership is already active. Check your email for the details.");
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }

  if (handle) return <MembershipPaymentStep payment={handle} onActive={onEnrolled} />;
  if (plans === null) return <p className="text-sm text-[var(--text-secondary)]">Loading your programme fee…</p>;
  const fee = plans.length > 0 && plans.every((p) => p.kind === "programme");
  if (!plans.length) return <p className="text-sm text-[var(--text-secondary)]">You are in. We will email you how to pay shortly.</p>;
  return (
    <div className="flex flex-col gap-4 text-sm">
      <p className="text-[var(--text-secondary)]">{fee ? "You are in. Pay the programme fee below to open your courses." : "You are in. Pay for your membership below to open your courses."}</p>
      {plans.map((p) => (
        <label key={p._id} className={`flex cursor-pointer gap-3 rounded-[var(--radius-card)] border p-4 ${planId === p._id ? "border-[var(--accent)]" : "border-[var(--border-subtle)]"}`}>
          {plans.length > 1 && <input type="radio" name="plan" className="mt-1" checked={planId === p._id} onChange={() => { setPlanId(p._id); }} />}
          <span className="flex-1">
            <span className="flex flex-wrap items-baseline justify-between gap-2"><b className="text-base">{p.name}</b><span className="text-lg font-semibold">{p.priceCents > 0 ? formatPrice(p.priceCents, p.currency) : "Free"}</span></span>
            {p.description && <span className="mt-1 block text-[var(--text-secondary)]">{p.description}</span>}
            {p.kind === "programme"
              ? <span className="mt-1 block text-[var(--text-secondary)]">Programme fee · {p.lifetime ? "your courses stay open for life" : `your courses stay open for ${p.validity ?? `${p.durationDays} days`}`}</span>
              : p.durationDays > 0 && <span className="mt-1 block text-[var(--text-secondary)]">{p.durationDays >= 365 && p.durationDays % 365 === 0 ? `${p.durationDays / 365} year${p.durationDays === 365 ? "" : "s"}` : `${p.durationDays} days`} of membership</span>}
          </span>
        </label>
      ))}
      {error && <p role="alert" className="text-[var(--danger,#dc2626)]">{error}</p>}
      <div><Button onClick={start} disabled={busy || !planId}>{busy ? "Please wait…" : fee ? "Pay programme fee" : "Pay now"}</Button></div>
    </div>
  );
}

/** Apply to the programme: the form, the interview and the payment all happen on this site. */
export default function ApplyPage() {
  const clientId = __GOOGLE_CLIENT_ID__;
  const gated = googleSignInConfigured(clientId);
  const [credential, setCredential] = useState<string | null>(null);
  // arriving from the training store with a signed note that they just signed in there: no second sign-in
  const [handoff, setHandoff] = useState<string | null>(() => new URLSearchParams(window.location.search).get("sso"));
  const [typedEmail, setTypedEmail] = useState("");
  const [signInError, setSignInError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | undefined>(undefined); // undefined = not asked yet
  const [tracks, setTracks] = useState<Track[]>([]);
  const [reapply, setReapply] = useState(false);
  // arriving from "Get this programme": the programme being applied for (kept when the sign-in note is taken out of the address)
  const [programme] = useState<string>(() => new URLSearchParams(window.location.search).get("programme") ?? "");
  const [another, setAnother] = useState(false);
  const [applications, setApplications] = useState<NonNullable<Mine["applications"]>>([]);
  const [prefilled, setPrefilled] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [d, setD] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<string[]>(() => { const q = new URLSearchParams(window.location.search).get("programme"); return q ? [q] : []; });
  const [why, setWhy] = useState("");
  const [hoursPerDay, setHoursPerDay] = useState("");
  const [restrictions, setRestrictions] = useState("");
  const [prior, setPrior] = useState("");
  const [priorDetails, setPriorDetails] = useState("");
  const [cP, setCP] = useState(false);
  const [coupon, setCoupon] = useState(false); // optional: would like a coupon code
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const who = handoff ? { handoff } : gated ? (credential ? { credential } : null) : typedEmail.includes("@") ? { email: typedEmail } : null;

  // the signed note is single-visit: take it out of the address bar so it is not kept in history or shared
  useEffect(() => {
    if (handoff) { const u = new URL(window.location.href); u.searchParams.delete("sso"); window.history.replaceState(null, "", u.pathname + u.search); }
  }, [handoff]);

  useEffect(() => {
    void apiJson<Track[]>("/admissions/tracks").then(setTracks).catch(() => setTracks([]));
  }, []);

  useEffect(() => {
    if (credential) setName(readGoogleProfile(credential).name || "");
  }, [credential]);

  useEffect(() => {
    if (!who) { setStatus(undefined); return; }
    if (!gated && !handoff) return; // typed address: asked on demand
    let cancelled = false;
    post<Mine>("/admissions/mine", { ...who, programmeId: programme || undefined })
      .then((r) => { if (cancelled) return; setStatus(r.application ?? null); applyMine(r); if (r.who.name) setName((n) => n || r.who.name); })
      .catch(() => { if (!cancelled) { setStatus(null); if (handoff) { setHandoff(null); setSignInError("Your sign-in has expired. Please sign in again."); } } });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [credential, handoff]);

  /** after a payment (or a 100% coupon) went through: ask again, so the progress line moves to Enrolled */
  async function refreshStatus() {
    if (!who) return;
    try { const r = await post<Mine>("/admissions/mine", { ...who, programmeId: programme || undefined }); setStatus(r.application ?? null); setApplications(r.applications ?? []); } catch { /* the page keeps showing the payment panel */ }
  }

  /** Keep the list of their applications, and start a new application filled in from what they gave last time (they can change any of it). */
  function applyMine(r: Mine) {
    setApplications(r.applications ?? []);
    const pr = r.profile;
    if (!pr || prefilled) return;
    setPrefilled(true);
    setName((n) => n || pr.name); setPhone((v) => v || pr.phone);
    setD((x) => ({ ...pr.details, ...x }));
    const a = pr.answers ?? {};
    setWhy((v) => v || a.why || ""); setHoursPerDay((v) => v || a.hoursPerDay || ""); setRestrictions((v) => v || a.restrictions || "");
    setPrior((v) => v || a.prior || ""); setPriorDetails((v) => v || a.priorDetails || "");
  }

  async function checkTyped() {
    if (!who) return;
    setBusy(true);
    try { const r = await post<Mine>("/admissions/mine", { ...who, programmeId: programme || undefined }); setStatus(r.application ?? null); applyMine(r); } catch { setStatus(null); } finally { setBusy(false); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!who) return;
    setError(null);
    if (!d.dob || !ageOf(d.dob) && ageOf(d.dob) !== 0) return setError("Please enter your date of birth.");
    if (!d.grade?.trim()) return setError("Please choose your class.");
    if (age !== null && level && age < level.minAge) return setError(`${level.name} is open from age ${level.minAge}. Please choose another level.`);
    if (parentRequired) {
      const phoneDigits = (d.parentPhone ?? "").replace(/\D/g, "");
      if (!d.parentName?.trim() || !d.parentEmail?.trim() || !d.parentRelation || phoneDigits.length < 7) return setError("Please fill in all your parent or guardian details: name, email, phone and relationship.");
    }
    if (blocked) return setError("This programme is not for you. Please choose another programme.");
    if (!picked.length) return setError("Please choose at least one track.");
    const hrs = Number(hoursPerDay);
    if (!(hrs >= 0.5 && hrs <= 24)) return setError("Please tell us how many hours per day you can give to the course (between 0.5 and 24).");
    for (const [k, label] of [["school", "school or institution"], ["city", "city"], ["country", "country"]] as const) if (!d[k]?.trim()) return setError(`Please enter your ${label}.`);
    if (!cP) return setError("Please tick the PDPA notice.");
    setBusy(true);
    try {
      const s = await post<Status>("/admissions/apply", {
        ...who, name, phone, details: { ...d, parentPhone: (d.parentPhone ?? "").replace(/\D/g, "").length >= 7 ? d.parentPhone : "" }, trackIds: picked, why, hoursPerDay: String(hrs), restrictions, prior, priorDetails, consentPdpa: cP, couponOptIn: coupon,
      });
      setStatus(s); setReapply(false); setAnother(false);
      void refreshStatus();
    } catch (err) {
      setError((err as Error).message);
    } finally { setBusy(false); }
  }

  const showForm = who && status !== undefined && (status === null || (status.stage === "declined" && reapply) || another);
  // programmes they have not applied for yet (a declined one can be applied for again)
  const open = tracks.filter((t) => !applications.some((a) => a.stage !== "declined" && a.trackIds.includes(t.id)));
  // under 16 (worked out from the date of birth): the parent or guardian details are required
  const ageOf = (dob?: string) => { if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null; const b = new Date(`${dob}T00:00:00`); if (Number.isNaN(b.getTime())) return null; const n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--; return a; };
  const age = ageOf(d.dob);
  const minor = age !== null && age >= 0 && age < 16;
  const level = CLASS_LEVELS.find((c) => c.name === d.grade);
  // a programme open only to some classes: the chosen one(s) that do not take this student's class
  const fits = (t: Track) => !t.classes?.length || !d.grade || t.classes.includes(d.grade);
  const notFor = picked.map((id) => tracks.find((t) => t.id === id)).filter((t): t is Track => !!t && !fits(t));
  const blocked = notFor.length > 0;
  // a parent or guardian is needed under 16, and for Primary and Secondary students whatever their age
  const parentRequired = minor || !!level?.parent;
  // a level the date of birth is too young for cannot stay chosen
  useEffect(() => {
    if (level && age !== null && age < level.minAge) setD((x) => ({ ...x, grade: "" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [age]);
  const today = new Date().toISOString().slice(0, 10);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setD((x) => ({ ...x, [k]: e.target.value }));
  // Where the applicant is on the progress line: filling the form is step 1; a declined application sits at "In review".
  const stepAt = !status || showForm ? 0 : status.stage === "declined" ? 1 : Math.max(1, STEPS.findIndex((x) => x.key === status.stage));

  return (
    <MarketingShell>
      <Helmet><title>Apply — SingAdvisor</title></Helmet>
      <EditablePage slug="apply">
      <Section>
        <div className="container-page">
          {/* the page container is wider than a form reads well: the content sits in its own narrower column */}
          <div className="mx-auto max-w-3xl">
          <p className="text-sm font-medium uppercase tracking-wide text-[var(--accent)]">Programme application</p>
          <h1 className="mt-3 text-3xl md:text-4xl">Apply to join</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] md:text-lg">
            Fill in one form, meet us for a short interview, then pay for your membership. Your training courses open as soon as you are in.
          </p>

          {who && status !== undefined && <Stepper at={stepAt} finished={status?.stage === "enrolled"} />}

          {!who && (
            <div className="mx-auto mt-8 flex max-w-md flex-col items-center gap-4 rounded-[var(--radius-card)] border border-[var(--border-subtle)] surface-sunken px-6 py-10 text-center sm:px-10">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--surface)] shadow-[var(--shadow-soft)]"><GoogleGIcon /></span>
              <p className="max-w-xs text-sm text-[var(--text-secondary)]">Start by signing in with Google. Everything about your application is tied to that account.</p>
              {gated ? (
                <div className="flex w-full justify-center">
                  <GoogleSignInButton clientId={clientId} onCredential={setCredential} onError={setSignInError} />
                </div>
              ) : (
                <div className="w-full"><Input type="email" placeholder="you@example.com" value={typedEmail} onChange={(e) => setTypedEmail(e.target.value)} /></div>
              )}
              {signInError && <p role="alert" className="text-sm font-medium text-red-600">{signInError}</p>}
            </div>
          )}

          {who && !gated && !handoff && status === undefined && (
            <div className="mx-auto mt-6 max-w-md"><Button onClick={checkTyped} disabled={busy} className="w-full">Continue</Button></div>
          )}

          {who && (gated || handoff) && status === undefined && <p className="mx-auto mt-8 max-w-md rounded-[var(--radius-card)] border border-[var(--border-subtle)] p-5 text-center text-sm text-[var(--text-secondary)]">Checking your application…</p>}

          {status && !showForm && (
            <div className={`${CARD} mt-6 flex flex-col gap-5 sm:p-8`}>
              <div>
                <p className="text-sm text-[var(--text-secondary)]">Your application{status.trackNames.length ? ` for ${status.trackNames.join(", ")}` : ""}</p>
                <p className="mt-1 text-2xl font-semibold">{status.stageLabel}</p>
              </div>
              {status.stage === "review" && <p className="text-sm text-[var(--text-secondary)]">We have your application and will look at it soon. You will get an email.</p>}
              {status.stage === "interview" && (
                status.interview ? (
                  <div className="text-sm">
                    <p className="font-medium">Your interview: {new Date(status.interview.at).toLocaleString("en-SG", { timeZone: "Asia/Singapore", dateStyle: "full", timeStyle: "short" })} (Singapore time), {status.interview.durationMin} minutes</p>
                    {status.interview.note && <p className="mt-1 text-[var(--text-secondary)]">{status.interview.note}</p>}
                    {status.interview.link && <div className="mt-3"><ButtonLink to={status.interview.link}>Join the meeting</ButtonLink></div>}
                  </div>
                ) : <p className="text-sm text-[var(--text-secondary)]">Your application was accepted. We will email you a time for a short interview.</p>
              )}
              {status.stage === "ready" && who && <PayForMembership who={{ ...who, programmeId: programme || status.trackIds?.[0] }} onEnrolled={refreshStatus} />}
              {status.stage === "enrolled" && (
                <div className="text-sm"><p className="text-[var(--text-secondary)]">You are enrolled. Welcome! Your courses are open.</p><div className="mt-3"><ButtonLink to="/trainings">Go to your courses</ButtonLink></div></div>
              )}
              {status.stage !== "declined" && (applications.length > 1 || open.length > 0) && (
                <div className="border-t border-[var(--border-subtle)] pt-4 text-sm">
                  {applications.length > 1 && (
                    <ul className="mb-3 flex flex-col gap-1 text-[var(--text-secondary)]">
                      {applications.map((a, i) => <li key={i}><b className="text-[var(--text-primary)]">{a.trackNames.join(", ")}</b> · {a.stageLabel}</li>)}
                    </ul>
                  )}
                  {open.length > 0 && (<>
                    <p className="text-[var(--text-secondary)]">Want to join another programme too? Your details are filled in already, so you only check them and send.</p>
                    <div className="mt-3"><Button variant="secondary" onClick={() => { setAnother(true); setPicked([]); setCP(false); setCoupon(false); }}>Apply for another programme</Button></div>
                  </>)}
                </div>
              )}
              {status.stage === "declined" && (
                <div className="text-sm">
                  <p className="text-[var(--text-secondary)]">We were not able to offer you a place this time.{status.declineReason ? ` ${status.declineReason}` : ""}</p>
                  <div className="mt-3"><Button variant="secondary" onClick={() => setReapply(true)}>Apply again</Button></div>
                </div>
              )}
            </div>
          )}

          {showForm && (
            <form onSubmit={submit} className="mt-6 flex flex-col gap-6">
              <Block title="About you" hint="So we know who is applying and how to reach you.">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Full name" htmlFor="ap-name" required><Input id="ap-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} /></Field>
                  <PhoneField name="phone" label="Phone number" required value={phone} onChange={setPhone} />
                  <Field label="Date of birth" htmlFor="ap-dob" required><Input id="ap-dob" type="date" required max={today} min="1920-01-01" value={d.dob ?? ""} onChange={set("dob")} /></Field>
                  <Field label="Class" htmlFor="ap-grade" required hint={age !== null && age < CLASS_LEVELS[0].minAge ? `Applications are open from age ${CLASS_LEVELS[0].minAge}.` : undefined}><Select id="ap-grade" required value={d.grade ?? ""} disabled={age === null} onChange={(e) => setD((x) => ({ ...x, grade: e.target.value }))}><option value="">{age === null ? "Enter your date of birth first" : "Choose your level"}</option>{CLASS_LEVELS.map((c) => { const tooYoung = age !== null && age < c.minAge; return <option key={c.name} value={c.name} disabled={tooYoung}>{tooYoung ? `${c.name} (from age ${c.minAge})` : c.name}</option>; })}</Select></Field>
                  <Field label="School / Institution" htmlFor="ap-school" required><Input id="ap-school" required value={d.school ?? ""} onChange={set("school")} /></Field>
                  <Field label="City" htmlFor="ap-city" required><Input id="ap-city" required value={d.city ?? ""} onChange={set("city")} /></Field>
                  <Field label="Country" htmlFor="ap-country" required><Input id="ap-country" required autoComplete="country-name" value={d.country ?? ""} onChange={set("country")} /></Field>
                </div>
              </Block>

              {blocked && (
                <div role="alert" className="rounded-[var(--radius-card)] border border-red-500/50 bg-red-500/10 p-5 text-sm">
                  <p className="text-base font-semibold text-red-600">{notFor.length === 1 ? "This programme is not for you." : "These programmes are not for you."}</p>
                  <ul className="mt-2 list-disc pl-5 text-[var(--text-secondary)]">
                    {notFor.map((t) => <li key={t.id}><strong>{t.name}</strong> is open to {(t.classes ?? []).join(", ")} only. You chose {d.grade}.</li>)}
                  </ul>
                  <p className="mt-2 text-[var(--text-secondary)]">Choose a different programme below, or change your class above if it is wrong. You cannot continue with this one.</p>
                </div>
              )}

              <fieldset disabled={blocked} className={`min-w-0 border-0 p-0 ${blocked ? "pointer-events-none opacity-50" : ""}`}>
              <Block title="Parent / guardian" hint={minor ? "Required, because you are under 16." : level?.parent ? "Required for Primary and Secondary students." : "Required if you are under 16, or in Primary or Secondary. Enter your date of birth and class above first."}>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Name" htmlFor="ap-pn" required={parentRequired}><Input id="ap-pn" required={parentRequired} value={d.parentName ?? ""} onChange={set("parentName")} /></Field>
                  <Field label="Email" htmlFor="ap-pe" required={parentRequired}><Input id="ap-pe" type="email" required={parentRequired} value={d.parentEmail ?? ""} onChange={set("parentEmail")} /></Field>
                  <PhoneField name="parentPhone" label="Phone" required={parentRequired} value={d.parentPhone ?? ""} onChange={(v) => setD((x) => ({ ...x, parentPhone: v }))} />
                  <Field label="Relationship" htmlFor="ap-pr" required={parentRequired}>
                    <Select id="ap-pr" required={parentRequired} value={d.parentRelation ?? ""} onChange={(e) => setD((x) => ({ ...x, parentRelation: e.target.value }))}><option value="">Choose</option>{["Mother", "Father", "Guardian", "Other"].map((r) => <option key={r}>{r}</option>)}</Select>
                  </Field>
                </div>
              </Block>
              </fieldset>

              <Block title="Your application" hint="Tell us what you would like to do and when you are free.">
                <Field label="Which training program(s) are you interested in?" htmlFor="ap-tracks" required>
                <div id="ap-tracks" className="flex flex-col gap-3">
                  {tracks.length === 0 && <p className="text-sm text-[var(--text-muted)]">Tracks could not be loaded. Please try again shortly.</p>}
                  {(another || programme ? open : tracks).map((t) => (
                    <label key={t.id} className={`${CHECK_ROW} items-center ${picked.includes(t.id) ? "border-[var(--accent)] bg-[var(--surface-sunken)]" : ""} ${!fits(t) && !picked.includes(t.id) ? "opacity-60" : ""}`}>
                      <input type="checkbox" className="h-4 w-4 shrink-0" checked={picked.includes(t.id)} disabled={!fits(t) && !picked.includes(t.id)} onChange={(e) => setPicked((x) => e.target.checked ? [...x, t.id] : x.filter((i) => i !== t.id))} />
                      <span>{t.name}{!fits(t) && <span className="mt-0.5 block text-xs text-red-600">Not for {d.grade}: open to {(t.classes ?? []).join(", ")}</span>}</span>
                    </label>
                  ))}
                </div>
              </Field>
                <fieldset disabled={blocked} className={`flex min-w-0 flex-col gap-5 border-0 p-0 ${blocked ? "pointer-events-none opacity-50" : ""}`}>
                <Field label="Why do you want to join this training program?" htmlFor="ap-why" required><Textarea id="ap-why" rows={4} value={why} onChange={(e) => setWhy(e.target.value)} required /></Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Number of hours per day you can give to the course" htmlFor="ap-av" required>
                <Input id="ap-av" type="number" inputMode="decimal" min={0.5} max={24} step={0.5} placeholder="e.g. 2" value={hoursPerDay} onChange={(e) => setHoursPerDay(e.target.value)} required />
              </Field>
                  <Field label="Any restrictions (optional)" htmlFor="ap-rs"><Input id="ap-rs" value={restrictions} onChange={(e) => setRestrictions(e.target.value)} /></Field>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Have you attended any similar training programs before?" htmlFor="ap-pr2">
                <Select id="ap-pr2" value={prior} onChange={(e) => setPrior(e.target.value)}><option value="">Choose</option><option>Yes</option><option>No</option></Select>
              </Field>
                  {prior === "Yes" && <Field label="If yes, please specify" htmlFor="ap-pd"><Input id="ap-pd" value={priorDetails} onChange={(e) => setPriorDetails(e.target.value)} /></Field>}
                </div>
                </fieldset>
              </Block>

              <fieldset disabled={blocked} className={`min-w-0 border-0 p-0 ${blocked ? "pointer-events-none opacity-50" : ""}`}>
              <section className={`${CARD} flex flex-col gap-4`}>
                <label className={CHECK_ROW}><input type="checkbox" className="mt-1 h-4 w-4 shrink-0" checked={cP} onChange={(e) => setCP(e.target.checked)} /><span><strong>I agree to the PDPA notice.</strong> By submitting this form, I consent to the collection, use, and disclosure of my personal data by SingAdvisor Pte Ltd and its partners for the purpose of training program administration, communication, and related activities.</span></label>
                <label className={CHECK_ROW}><input type="checkbox" className="mt-1 h-4 w-4 shrink-0" checked={coupon} onChange={(e) => setCoupon(e.target.checked)} />I would like to opt for a coupon code <span className="text-[var(--text-muted)]">(optional)</span></label>
                {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
                <div className="flex justify-end pt-1">
                  <Button type="submit" disabled={busy || blocked} className="w-full sm:w-auto sm:min-w-[14rem]">{busy ? "Sending…" : "Send my application"}</Button>
                </div>
              </section>
              </fieldset>
            </form>
          )}
          </div>
        </div>
      </Section>
      </EditablePage>
    </MarketingShell>
  );
}
