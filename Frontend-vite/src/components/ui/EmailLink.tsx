import type { AnchorHTMLAttributes, MouseEvent } from "react";

/**
 * An email address that always does something when clicked.
 *
 * A plain `mailto:` link hands off to whatever mail app the visitor's device has
 * registered, and on many computers there is none — the click then silently does
 * nothing. So: try `mailto:` first, and if the page has not been left (no mail
 * app took focus) within a moment, open a Gmail compose window addressed to the
 * same address. The href stays a real `mailto:` so right-click copy, long-press
 * and assistive tech keep working.
 */
export function EmailLink({ email, children, onClick, ...rest }: { email: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  function handle(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();

    let handedOff = false;
    const mark = () => {
      handedOff = true;
    };
    const onVisibility = () => {
      if (document.hidden) mark();
    };
    window.addEventListener("blur", mark, { once: true });
    document.addEventListener("visibilitychange", onVisibility);

    window.location.href = `mailto:${email}`;

    window.setTimeout(() => {
      window.removeEventListener("blur", mark);
      document.removeEventListener("visibilitychange", onVisibility);
      if (!handedOff) {
        window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}`, "_blank", "noopener,noreferrer");
      }
    }, 1200);
  }

  return (
    <a href={`mailto:${email}`} onClick={handle} {...rest}>
      {children}
    </a>
  );
}
