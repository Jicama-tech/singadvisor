import { lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import CrmList from "@/pages/admin/CrmList";

const AdmissionsList = lazy(() => import("@/pages/admin/AdmissionsList"));

/** CRM: the contacts, and the programme applications as the one other tab. */
export default function CrmHome() {
  const [params, setParams] = useSearchParams();
  const view = params.get("view") === "applications" ? "applications" : "contacts";
  const tabs = [{ key: "contacts", label: "Contacts" }, { key: "applications", label: "Applications" }];
  return (
    <div>
      <div role="tablist" className="mb-6 flex gap-1 border-b border-[var(--border-subtle)]">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={view === t.key}
            onClick={() => setParams(t.key === "contacts" ? {} : { view: t.key })}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${view === t.key ? "border-[var(--accent)] text-[var(--accent)]" : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {view === "applications" ? <Suspense fallback={null}><AdmissionsList /></Suspense> : <CrmList />}
    </div>
  );
}
