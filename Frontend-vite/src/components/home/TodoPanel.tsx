import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { GoogleSignInButton, googleSignInConfigured } from "@/components/ui/GoogleSignIn";
import { Section } from "@/components/ui/Section";
import { clearMemberCredential, loadMemberCredential, saveMemberCredential } from "@/lib/memberSession";
import { cn } from "@/lib/utils";

type Todo = { _id: string; title: string; href: string; done: boolean };

/** Ready-made items that resume the common next steps. Tapping one adds it to
 * the list with its link, so "continue" is one click later. */
const SUGGESTIONS: { title: string; href: string }[] = [
  { title: "Choose a programme to enrol in", href: "/trainings" },
  { title: "Register for an upcoming event", href: "/events" },
  { title: "Book a consultation with Mr Venkat", href: "/#calendar" },
  { title: "Finish my membership sign-up", href: "/membership" },
];

async function api<T>(credential: string, path = "", init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${__API_URL__}/todos${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", "x-member-credential": credential, ...init.headers },
  });
  if (res.status === 401 || res.status === 400) throw new Error("auth");
  if (!res.ok) throw new Error("failed");
  return (await res.json()) as T;
}

/** Personal to-do list for a signed-in member. Sign-in is the same Google
 * credential the members-only articles use (memberSession.ts), so a reader
 * already signed in there is already signed in here. */
export function TodoPanel() {
  const clientId = __GOOGLE_CLIENT_ID__;
  const [credential, setCredential] = useState<string | null>(() => loadMemberCredential());
  const [items, setItems] = useState<Todo[] | null>(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  /** Things the member has started for real (unpaid or unconfirmed enrolments), read from their records. */
  const [pending, setPending] = useState<{ title: string; href: string }[]>([]);

  const signOut = useCallback(() => {
    clearMemberCredential();
    setCredential(null);
    setItems(null);
  }, []);

  useEffect(() => {
    if (!credential) return;
    let cancelled = false;
    api<Todo[]>(credential)
      .then((rows) => !cancelled && setItems(rows))
      .catch((e: Error) => {
        if (cancelled) return;
        if (e.message === "auth") signOut();
        else setError("Could not load your to-do list.");
      });
    return () => {
      cancelled = true;
    };
  }, [credential, signOut]);

  useEffect(() => {
    if (!credential) return;
    let cancelled = false;
    api<{ title: string; href: string }[]>(credential, "/unfinished")
      .then((rows) => !cancelled && setPending(rows))
      .catch(() => !cancelled && setPending([]));
    return () => {
      cancelled = true;
    };
  }, [credential]);

  if (!credential) {
    if (!googleSignInConfigured(clientId)) return null;
    return (
      <Section className="!py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border border-dashed border-[var(--border-strong)] p-5">
          <p className="text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">Keep a to-do list.</span> Sign in to save tasks and pick up where you left off.
          </p>
          <div className="w-full sm:w-auto sm:min-w-[14rem]">
            <GoogleSignInButton
              clientId={clientId}
              label="Sign in with Google"
              onCredential={(c) => {
                saveMemberCredential(c);
                setCredential(c);
              }}
            />
          </div>
        </div>
      </Section>
    );
  }

  async function add(title: string, href = "") {
    if (!credential || !title.trim()) return;
    setError("");
    try {
      const created = await api<Todo>(credential, "", { method: "POST", body: JSON.stringify({ title: title.trim(), ...(href ? { href } : {}) }) });
      setItems((cur) => [created, ...(cur ?? [])]);
    } catch (e) {
      if ((e as Error).message === "auth") signOut();
      else setError("Could not add that item.");
    }
  }

  async function toggle(t: Todo) {
    if (!credential) return;
    setItems((cur) => (cur ?? []).map((x) => (x._id === t._id ? { ...x, done: !x.done } : x)));
    try {
      await api<Todo>(credential, `/${t._id}`, { method: "PATCH", body: JSON.stringify({ done: !t.done }) });
    } catch {
      setItems((cur) => (cur ?? []).map((x) => (x._id === t._id ? t : x)));
      setError("Could not update that item.");
    }
  }

  async function remove(t: Todo) {
    if (!credential) return;
    const before = items;
    setItems((cur) => (cur ?? []).filter((x) => x._id !== t._id));
    try {
      await api(credential, `/${t._id}`, { method: "DELETE" });
    } catch {
      setItems(before);
      setError("Could not remove that item.");
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void add(draft);
    setDraft("");
  }

  const open = (items ?? []).filter((t) => !t.done);
  const done = (items ?? []).filter((t) => t.done);
  const unused = SUGGESTIONS.filter((s) => !(items ?? []).some((t) => t.title === s.title));

  return (
    <Section id="todo" className="!py-10">
      <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] surface-raised p-5 shadow-[var(--shadow-soft)] md:p-7">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-2xl">Your to-do list</h2>
          <button type="button" onClick={signOut} className="text-sm text-[var(--text-muted)] hover:text-[var(--accent)]">Sign out</button>
        </div>

        <form onSubmit={onSubmit} className="mt-4 flex gap-2">
          <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={160} placeholder="Add a task…" aria-label="New task" className="h-11 min-w-0 flex-1 rounded-full border border-[var(--border-strong)] bg-transparent px-4 text-sm outline-none focus:border-[var(--accent)]" />
          <button type="submit" disabled={!draft.trim()} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-white disabled:opacity-50" aria-label="Add task">
            <Icon name="plus" size={18} />
          </button>
        </form>

        {pending.length > 0 && (
          <div className="mt-5 rounded-xl bg-[var(--accent-soft)] p-4">
            <p className="text-sm font-semibold text-[var(--accent-on-soft)]">Pick up where you left off</p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {pending.map((p) => (
                <li key={p.title} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 text-[var(--text-primary)]">{p.title}</span>
                  <Link to={p.href} className="inline-flex shrink-0 items-center gap-1 font-medium text-[var(--accent)] hover:underline">
                    Continue <Icon name="arrow-right" size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {error && <p className="mt-3 text-sm text-[var(--danger,#d6453d)]" role="alert">{error}</p>}

        {items === null ? (
          <div className="mt-5 h-5 w-1/3 animate-pulse rounded bg-[var(--surface-sunken)]" />
        ) : (
          <ul className="mt-4 flex flex-col divide-y divide-[var(--border-subtle)]">
            {[...open, ...done].map((t) => (
              <li key={t._id} className="flex items-center gap-3 py-2.5">
                <input type="checkbox" checked={t.done} onChange={() => void toggle(t)} aria-label={`Mark "${t.title}" ${t.done ? "not done" : "done"}`} className="h-4 w-4 shrink-0 accent-[var(--accent)]" />
                <span className={cn("min-w-0 flex-1 text-sm", t.done && "text-[var(--text-muted)] line-through")}>{t.title}</span>
                {t.href && !t.done && (
                  <Link to={t.href} className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[var(--accent)] hover:underline">
                    Continue <Icon name="arrow-right" size={14} />
                  </Link>
                )}
                <button type="button" onClick={() => void remove(t)} aria-label={`Delete "${t.title}"`} className="shrink-0 text-[var(--text-muted)] hover:text-[var(--danger,#d6453d)]">
                  <Icon name="trash" size={16} />
                </button>
              </li>
            ))}
            {items.length === 0 && <li className="py-3 text-sm text-[var(--text-muted)]">Nothing here yet — add a task or start from a suggestion below.</li>}
          </ul>
        )}

        {unused.length > 0 && (
          <div className="mt-5">
            <p className="text-xs uppercase tracking-wide text-[var(--text-muted)]">Suggested next steps</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {unused.map((s) => (
                <button key={s.title} type="button" onClick={() => void add(s.title, s.href)} className="rounded-full border border-[var(--border-strong)] px-3.5 py-1.5 text-sm transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]">
                  + {s.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Section>
  );
}
