import { useState } from "react";
import { apiJson } from "@/lib/adminFetch";
import { formatPrice } from "@/lib/utils";

export type CouponResult = {
  valid: boolean;
  code: string;
  listAmountCents: number;
  discountCents: number;
  amountCents: number;
  currency: string;
  error: string | null;
};

/**
 * "Have a coupon?" for a membership. The code is made in OBIES (Subscriptions → Coupons); the server asks OBIES what it is worth for
 * this plan, so what shows here is only a preview — the purchase asks again and the price it charges is the one it works out itself.
 * `onApplied` reports the code that is good to send with the purchase (null when none, or after Remove).
 */
export function CouponBox({ planId, onApplied }: { planId: string; onApplied: (code: string | null, result?: CouponResult | null) => void }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CouponResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function apply() {
    const c = code.trim();
    if (!c) return;
    setBusy(true);
    setError(null);
    try {
      const r = await apiJson<CouponResult>(`/memberships/plans/${planId}/coupon`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: c }),
      });
      if (r.valid) {
        setResult(r);
        onApplied(r.code, r);
      } else {
        setResult(null);
        onApplied(null);
        setError(r.error || "This coupon code is not valid.");
      }
    } catch (err) {
      setResult(null);
      onApplied(null);
      setError((err as Error).message || "We could not check the coupon just now.");
    } finally {
      setBusy(false);
    }
  }

  function remove() {
    setResult(null);
    setError(null);
    setCode("");
    onApplied(null);
  }

  if (result) {
    return (
      <div className="rounded-xl border border-[var(--accent)] bg-[var(--accent-soft,transparent)] px-4 py-3 text-sm" role="status">
        <p className="flex flex-wrap items-center justify-between gap-2">
          <span>
            Coupon <b className="font-mono">{result.code}</b> applied: {formatPrice(result.discountCents, result.currency)} off
          </span>
          <button type="button" onClick={remove} className="text-xs font-medium text-[var(--accent)] hover:underline">
            Remove
          </button>
        </p>
        <p className="mt-1 text-[var(--text-secondary)]">
          <s>{formatPrice(result.listAmountCents, result.currency)}</s>{" "}
          <b className="text-[var(--text-primary)]">{result.amountCents > 0 ? formatPrice(result.amountCents, result.currency) : "Free"}</b>
        </p>
        {result.amountCents <= 0 && <p className="mt-1 font-medium text-[var(--accent)]">100% off: no payment needed, your membership starts straight away.</p>}
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="self-start text-sm font-medium text-[var(--accent)] hover:underline">
        Have a coupon code?
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <label htmlFor="mem-coupon" className="font-medium text-[var(--text-primary)]">Coupon code</label>
      <div className="flex gap-2">
        <input
          id="mem-coupon"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void apply();
            }
          }}
          maxLength={40}
          autoComplete="off"
          placeholder="WELCOME20"
          className="min-w-0 flex-1 rounded-[var(--radius-input,0.75rem)] border border-[var(--border-subtle)] bg-transparent px-3 py-2 font-mono"
        />
        <button
          type="button"
          onClick={() => void apply()}
          disabled={busy || !code.trim()}
          className="rounded-[var(--radius-input,0.75rem)] border border-[var(--border-subtle)] px-4 py-2 font-medium disabled:opacity-50"
        >
          {busy ? "Checking…" : "Apply"}
        </button>
      </div>
      {error && <p role="alert" className="text-[var(--danger,#dc2626)]">{error}</p>}
    </div>
  );
}
