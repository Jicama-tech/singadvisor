import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { fetchHomeConfig } from "@/lib/homeConfig";
import { cn } from "@/lib/utils";

type Turn = { role: "user" | "assistant"; content: string; links?: { label: string; href: string }[] };

const GREETING: Turn = {
  role: "assistant",
  content: "Hi! I can answer questions about our trainings, events, consultancy and membership, explain terms, or connect you with an adviser. What can I help with?",
};
const QUICK = ["What trainings do you offer?", "How can I speak to an adviser?", "Where is your office?"];

/** Floating chat assistant. Sits above the WhatsApp button. History lives in
 * component state only — closing the tab ends the conversation. */
export function ChatAssistant() {
  /** Hidden until the admin has switched it on (Settings -> Homepage); a failed fetch keeps it hidden. */
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([GREETING]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchHomeConfig().then((c) => !cancelled && setEnabled(c.chatEnabled));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [turns, open]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const next: Turn[] = [...turns, { role: "user", content }];
    setTurns(next);
    setDraft("");
    setBusy(true);
    try {
      const res = await fetch(`${__API_URL__}/assistant/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The greeting is ours, not the visitor's conversation — leave it out.
        body: JSON.stringify({ messages: next.slice(1).map(({ role, content: c }) => ({ role, content: c })) }),
      });
      if (res.status === 429) throw new Error("You're sending messages quickly — please wait a moment.");
      if (!res.ok) throw new Error("Sorry, I couldn't answer that just now.");
      const body = (await res.json()) as { reply: string; links: { label: string; href: string }[] };
      setTurns([...next, { role: "assistant", content: body.reply, links: body.links }]);
    } catch (err) {
      setTurns([
        ...next,
        { role: "assistant", content: err instanceof Error ? err.message : "Sorry, something went wrong.", links: [{ label: "Contact us", href: "/contact" }] },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(draft);
  }

  if (!enabled) return null;

  return (
    <>
      {open && (
        <div role="dialog" aria-label="SingAdvisor assistant" className="fixed bottom-24 right-4 z-40 flex h-[min(32rem,calc(100vh-8rem))] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-[var(--shadow-lift)] sm:right-6">
          <div className="flex items-center justify-between bg-[var(--accent)] px-4 py-3 text-white">
            <div className="flex items-center gap-2 font-semibold"><Icon name="sparkles" size={18} /> Ask SingAdvisor</div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat"><Icon name="x" size={18} /></button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {turns.map((t, i) => (
              <div key={i} className={cn("flex flex-col gap-2", t.role === "user" ? "items-end" : "items-start")}>
                <p className={cn("max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm leading-relaxed", t.role === "user" ? "bg-[var(--accent)] text-white" : "surface-sunken text-[var(--text-primary)]")}>{t.content}</p>
                {t.links && t.links.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {t.links.map((l) => (
                      <Link key={l.href} to={l.href} onClick={() => setOpen(false)} className="rounded-full border border-[var(--accent)] px-3 py-1 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]">{l.label}</Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && <p className="text-sm text-[var(--text-muted)]">Thinking…</p>}
            {turns.length === 1 && (
              <div className="flex flex-wrap gap-2">
                {QUICK.map((q) => (
                  <button key={q} type="button" onClick={() => void send(q)} className="rounded-full border border-[var(--border-strong)] px-3 py-1 text-xs hover:border-[var(--accent)]">{q}</button>
                ))}
              </div>
            )}
            <div ref={end} />
          </div>

          <form onSubmit={onSubmit} className="flex gap-2 border-t border-[var(--border-subtle)] p-3">
            <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={600} placeholder="Type your question…" aria-label="Your question" className="h-10 min-w-0 flex-1 rounded-full border border-[var(--border-strong)] bg-transparent px-4 text-sm outline-none focus:border-[var(--accent)]" />
            <button type="submit" disabled={busy || !draft.trim()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-white disabled:opacity-50" aria-label="Send"><Icon name="arrow-right" size={16} /></button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close assistant" : "Open assistant"}
        aria-expanded={open}
        className="fixed bottom-24 right-6 z-40 grid h-12 w-12 place-items-center rounded-full bg-[var(--accent)] text-white shadow-[var(--shadow-lift)] transition-transform hover:scale-105 active:scale-95"
        style={open ? { display: "none" } : undefined}
      >
        <Icon name="sparkles" size={22} />
      </button>
    </>
  );
}
