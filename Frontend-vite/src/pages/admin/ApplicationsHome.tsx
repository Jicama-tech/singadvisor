import { lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";

const AdmissionsList = lazy(() => import("@/pages/admin/AdmissionsList"));
const JobApplicationsList = lazy(() => import("@/pages/admin/ApplicationsList"));

/**
 * Applications: the people who applied for a training programme (the Apply
 * page: review, interview, payment, enrolled) and, as the second tab, the
 * people who applied for a role on Careers.
 */
export default function ApplicationsHome() {
  const [params, setParams] = useSearchParams();
  // a link into one job's applications (?job=...) belongs to the jobs tab
  const view = params.get("tab") === "jobs" || params.get("job") ? "jobs" : "training";
  const tabs = [{ key: "training", label: "Training applications" }, { key: "jobs", label: "Job applications" }];
  return (
    <div>
      <div role="tablist" className="mb-6 flex gap-1 border-b border-[var(--border-subtle)]">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={view === t.key}
            onClick={() => setParams(t.key === "training" ? {} : { tab: t.key })}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${view === t.key ? "border-[var(--accent)] text-[var(--accent)]" : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <Suspense fallback={null}>{view === "jobs" ? <JobApplicationsList /> : <AdmissionsList />}</Suspense>
    </div>
  );
}
