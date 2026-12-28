import { useEffect, useState } from "react";
import { AppImage as Image } from "@/components/ui/AppImage";
import { fetchTrainingBySlug, fetchTrainings, type TrainingDoc } from "@/lib/contentClient";
import { withBackendUrl } from "@/lib/media-url";
import { resolveAbout } from "@/lib/aboutContent";

type Trainer = NonNullable<TrainingDoc["trainers"]>[number];
type Person = { _id: string; name: string; title?: string; bio?: string; photo?: string; qualifications?: string[]; email?: string; links?: { label: string; url: string }[] };

/** The people on the About page: those added in Settings → About, else the facilitators on published trainings. */
export function TeamBlock({ eyebrow, title }: { eyebrow: string; title: string }) {
  const [team, setTeam] = useState<Person[] | null>(null);

  useEffect(() => {
    let off = false;
    void (async () => {
      let custom: Person[] = [];
      try {
        const res = await fetch(`${__API_URL__}/settings/public`);
        if (res.ok) {
          const about = resolveAbout(((await res.json()) as { about?: Partial<Record<string, string>> }).about) as unknown as Record<string, string>;
          custom = [1, 2, 3, 4, 5, 6].map((n) => {
            const g = (f: string) => (about[`team${n}${f}`] ?? "").trim();
            const links = ([["Website", "Website"], ["Linkedin", "LinkedIn"], ["Twitter", "X"], ["Instagram", "Instagram"], ["Youtube", "YouTube"], ["Facebook", "Facebook"]] as const)
              .map(([f, label]) => ({ label, url: g(f) })).filter((l) => /^https?:\/\//i.test(l.url));
            return { _id: `team-${n}`, name: g("Name"), title: g("Role"), bio: g("Bio"), photo: g("Photo"), qualifications: g("Qualifications").split("\n").map((q) => q.trim()).filter(Boolean), email: g("Email"), links };
          }).filter((x) => x.name);
        }
      } catch { /* fall through to the facilitators */ }
      if (custom.length) { if (!off) setTeam(custom); return; }
      const trainings = await fetchTrainings();
      const seen = new Set<string>();
      const unique = trainings.filter((t) => { const ids = t.trainerIds ?? []; if (ids.every((id) => seen.has(id))) return false; ids.forEach((id) => seen.add(id)); return true; });
      const details = await Promise.all(unique.map((t) => fetchTrainingBySlug(t.slug)));
      const byId = new Map<string, Trainer>();
      for (const d of details) for (const tr of d?.trainers ?? []) byId.set(tr._id, tr);
      if (!off) setTeam([...byId.values()].sort((a, b) => a.name.localeCompare(b.name)));
    })();
    return () => { off = true; };
  }, []);

  if (!team || team.length === 0) return null;
  return (
    <div>
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
        {eyebrow && <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">{eyebrow}</span>}
        {title && <h2 className="text-3xl md:text-4xl">{title}</h2>}
      </div>
      <div className="mx-auto mt-12 grid max-w-4xl gap-6 sm:grid-cols-2">
        {team.map((t) => (
          <div key={t._id} className="flex flex-col gap-4 rounded-[var(--radius-card)] surface-raised p-7 shadow-[var(--shadow-soft)] sm:flex-row">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full surface-sunken">
              {t.photo ? <Image src={withBackendUrl(t.photo)} alt="" fill sizes="96px" className="object-cover" /> : (
                <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-[var(--text-secondary)]">{t.name.trim().charAt(0).toUpperCase()}</div>
              )}
            </div>
            <div>
              <h3 className="text-lg">{t.name}</h3>
              <p className="text-sm text-[var(--accent)]">{t.title}</p>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">{t.bio}</p>
              {!!t.qualifications?.length && <ul className="mt-3 list-disc space-y-0.5 pl-5 text-sm text-[var(--text-secondary)]">{t.qualifications.map((q) => <li key={q}>{q}</li>)}</ul>}
              {(t.email || !!t.links?.length) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {t.email && <a href={`mailto:${t.email}`} className="rounded-full border border-[var(--border)] px-3 py-1 text-xs font-medium text-[var(--accent)] hover:underline">{t.email}</a>}
                  {t.links?.map((l) => <a key={l.label} href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-[var(--border)] px-3 py-1 text-xs font-medium text-[var(--accent)] hover:underline">{l.label}</a>)}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
