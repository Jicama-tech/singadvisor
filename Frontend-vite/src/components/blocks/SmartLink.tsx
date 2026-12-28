import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/** A link that stays inside this app when it can: /trainings and /learn are other apps, so those (and #sections, mailto:, tel:, https://) are plain anchors. */
export function SmartLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const inApp = href.startsWith("/") && !href.startsWith("/trainings") && !href.startsWith("/learn");
  const external = /^https?:\/\//.test(href);
  if (inApp) return <Link to={href} className={className}>{children}</Link>;
  return <a href={href} className={className} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}</a>;
}

export const buttonClass = (secondary = false) =>
  `inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-[0.9375rem] font-medium transition-all duration-200 ${
    secondary
      ? "border border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
      : "bg-[var(--accent)] text-[var(--accent-foreground)] shadow-[var(--shadow-soft)] hover:bg-[var(--accent-hover)]"
  }`;
