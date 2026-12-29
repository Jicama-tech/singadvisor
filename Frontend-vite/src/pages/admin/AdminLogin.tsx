import { Helmet } from "react-helmet-async";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { LoginForm } from "@/components/admin/LoginForm";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { SITE } from "@/lib/constants";

/**
 * SPA login page. The Next version also offered a one-click demo sign-in
 * gated by DEMO_LOGIN_EMAIL/PASSWORD — deliberately NOT ported: those
 * credentials lived server-side there, while a SPA would have to ship the
 * password in the public JS bundle, which is strictly worse. Demo access
 * can be re-added later as a Backend-issued feature instead.
 */
export default function AdminLogin() {
  const { user, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const next = searchParams.get("next") ?? undefined;

  if (loading) return null;
  if (user) return <Navigate to="/admin" replace />;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--surface)] text-[var(--text-primary)]">
      <Helmet>
        <title>Sign in — SingAdvisor</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      {/* Soft glow of the site's accent colour, so the page follows whichever theme (light or dark) is on. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60rem 36rem at 50% -10%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 70%), radial-gradient(40rem 30rem at 100% 110%, color-mix(in srgb, var(--accent) 10%, transparent), transparent 70%)",
        }}
      />

      <header className="relative flex items-center justify-between px-5 py-4 sm:px-8">
        <Link
          to="/"
          className="text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
        >
          &larr; Back to site
        </Link>
        <ThemeToggle />
      </header>

      <main className="relative flex flex-1 items-center justify-center px-5 pb-16">
        <div className="w-full max-w-sm">
          <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] surface-raised p-8 text-center shadow-[var(--shadow-soft)] sm:p-10">
            <Link to="/" className="inline-block" aria-label="SingAdvisor home">
              <img src="/Images/logo/Log.png" alt={SITE.name} className="mx-auto h-10 w-auto dark:hidden" />
              <img src="/Images/logo/Logwhite.png" alt={SITE.name} className="mx-auto hidden h-10 w-auto dark:block" />
            </Link>
            <h1 className="mt-6 text-2xl">Welcome back</h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Sign in to manage site content.
            </p>
            <div className="mt-8 text-left">
              <LoginForm next={next} />
            </div>
          </div>
          <p className="mt-6 text-center text-xs text-[var(--text-secondary)]">
            &copy; {new Date().getFullYear()} {SITE.name}
          </p>
        </div>
      </main>
    </div>
  );
}
