import { Icon } from "@/components/ui/Icon";

/** One tip per calendar day (Singapore time), cycling through the list, so
 * everyone sees the same line on the same day and it changes at midnight. */
const TIPS = [
  "A little planning today can save a lot of stress tomorrow.",
  "A few minutes of comparison now can save hours later.",
  "Good planning helps your money go further.",
  "Set aside something first, spend what is left — not the other way round.",
  "Small, regular savings beat big, occasional ones.",
  "Write down this week's one priority before the week starts.",
  "Learning a skill now is the cheapest way to earn more later.",
  "Review your commitments each month — unused subscriptions add up.",
  "The best time to ask for advice is before the decision, not after.",
  "Joining a programme with others makes it far likelier you finish it.",
];

export function tipForToday(now = new Date(), tips: string[] = TIPS): string {
  const sg = new Date(now.getTime() + (8 * 60 + now.getTimezoneOffset()) * 60_000);
  const day = Math.floor(Date.UTC(sg.getFullYear(), sg.getMonth(), sg.getDate()) / 86_400_000);
  return tips[day % tips.length];
}

/** `tips` from the admin; empty falls back to the built-in list. */
export function DailyTip({ tips }: { tips?: string[] }) {
  const list = tips && tips.length > 0 ? tips : TIPS;
  return (
    <aside aria-label="Tip of the day" className="border-y border-[var(--border-subtle)] bg-[var(--accent-soft)]">
      <div className="container-page flex items-center gap-3 py-4 text-sm md:justify-center md:text-base">
        <Icon name="sparkles" size={18} className="shrink-0 text-[var(--accent-on-soft)]" />
        <p className="text-[var(--accent-on-soft)]">
          <span className="font-semibold">Tip of the day · </span>
          <span className="italic">“{tipForToday(new Date(), list)}”</span>
        </p>
      </div>
    </aside>
  );
}
