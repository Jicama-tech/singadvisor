
import { AppImage as Image } from "@/components/ui/AppImage";
import { Link } from "react-router-dom";
import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SiteSearch } from "@/components/site/SiteSearch";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { cn } from "@/lib/utils";

// The navbar always lists every page: hiding a section on the Landing page
// changes the home page only, never these links.
// Trainings opens SingAdvisor's course store on Gurukulam, served at
// /learn/* by nginx (see Deployment/nginx-singadvisor.conf). It is not a
// route of this app, so it must be a full page load: see isOtherSite.
const TRAININGS_STORE = "/trainings";

const NAV = [
  { href: TRAININGS_STORE, label: "Trainings" },
  { href: "/events", label: "Events" },
  { href: "/consultancy", label: "Consultancy" },
  { href: "/careers", label: "Careers" },
  { href: "/blog", label: "Blog" },
  { href: "/life", label: "Life" },
  { href: "/newsletter", label: "Newsletter" },
  { href: "/about", label: "About" },
] as const;

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  // Close the mobile sheet whenever the route changes.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Prevent the page scrolling behind the open mobile sheet.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  /** /learn/* is the Gurukulam store, outside this app: a router <Link> would
   * stay inside the SPA and land on its "page not found". */
  const isOtherSite = (href: string) => (href.startsWith("/learn/") || href === "/trainings");

  const visibleNav = NAV;

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b transition-all duration-300",
        scrolled
          ? "border-[var(--border-subtle)] bg-[var(--surface)]/85 backdrop-blur-lg"
          : "border-transparent bg-[var(--surface)]",
      )}
    >
      <nav
        aria-label="Main"
        className="container-page flex h-18 items-center justify-between gap-4"
      >
        <Link
          to="/"
          className="flex shrink-0 items-center"
          aria-label="SingAdvisor home"
        >
          <Image
            src="/Images/logo/Log.png"
            alt="SingAdvisor"
            width={168}
            height={44}
            priority
            className="h-9 w-auto dark:hidden"
          />
          <Image
            src="/Images/logo/Logwhite.png"
            alt="SingAdvisor"
            width={168}
            height={44}
            priority
            className="hidden h-9 w-auto dark:block"
          />
        </Link>

        <ul className="hidden items-center gap-0.5 xl:flex">
          {visibleNav.map((item) => {
            const className = cn(
              // inline-block: an inline link's padding box is the text line, so the
              // absolutely-positioned active underline below knocked the active
              // item out of line with its neighbours.
              "relative inline-block rounded-full px-3 py-2 text-sm font-medium leading-6 transition-colors",
              isActive(item.href)
                ? "text-[var(--accent)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
            );
            return (
              <li key={item.href}>
                {isOtherSite(item.href) ? (
                  <a href={item.href} className={className}>
                    {item.label}
                  </a>
                ) : (
                  <Link
                    to={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={className}
                  >
                    {item.label}
                    {isActive(item.href) && (
                      <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-[var(--accent)]" />
                    )}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2">
          <SiteSearch onNavigate={() => setOpen(false)} />
          <ThemeToggle />
          {/* Wrapped rather than putting `hidden sm:inline-flex` on the button:
              the button's own base class already sets `inline-flex`, and which
              display utility wins is decided by stylesheet order, not class
              order — so the button would stay visible on mobile. */}
          {/* the student dashboard lives on the Training site; a plain link, it is not a route of this app */}
          <a href="/trainings/login" className="hidden h-9 items-center whitespace-nowrap rounded-full border border-[var(--border-strong)] px-3.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)] xl:inline-flex">
            Student login
          </a>
          <span className="hidden sm:contents">
            <ButtonLink to="/contact" size="sm">
              Get in touch
            </ButtonLink>
          </span>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className="grid h-10 w-10 place-items-center rounded-full text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-sunken)] xl:hidden"
          >
            <Icon name={open ? "x" : "menu"} />
          </button>
        </div>
      </nav>

      {open && (
        <div
          id="mobile-menu"
          className="border-t border-[var(--border-subtle)] bg-[var(--surface)] xl:hidden"
        >
          <ul className="container-page flex flex-col py-3">
            {visibleNav.map((item) => {
              const className = cn(
                "flex items-center justify-between rounded-xl px-3 py-3 text-base font-medium transition-colors",
                isActive(item.href)
                  ? "bg-[var(--accent-soft)] text-[var(--accent-on-soft)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-sunken)]",
              );
              const inner = (
                <>
                  {item.label}
                  <Icon name="arrow-right" size={16} />
                </>
              );
              return (
                <li key={item.href}>
                  {isOtherSite(item.href) ? (
                    <a href={item.href} className={className}>{inner}</a>
                  ) : (
                    <Link to={item.href} aria-current={isActive(item.href) ? "page" : undefined} className={className}>
                      {inner}
                    </Link>
                  )}
                </li>
              );
            })}
            <li>
              <a href="/trainings/login" className="flex items-center justify-between rounded-xl px-3 py-3 text-base font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-sunken)]">
                Student login
                <Icon name="arrow-right" size={16} />
              </a>
            </li>
            <li className="mt-2 px-3">
              <ButtonLink to="/contact" className="w-full">
                Get in touch
              </ButtonLink>
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}
