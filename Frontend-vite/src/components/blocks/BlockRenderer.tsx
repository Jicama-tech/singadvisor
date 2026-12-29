import type { ReactNode } from "react";
import type { PagePart } from "@/lib/page-parts";
import { AppImage as Image } from "@/components/ui/AppImage";
import { Carousel } from "@/components/blocks/Carousel";
import { SmartLink, buttonClass } from "@/components/blocks/SmartLink";
import { TeamBlock } from "@/components/blocks/TeamBlock";
import { Icon } from "@/components/ui/Icon";
import { bold, embedUrl, list, paragraphs, str, type Block } from "@/lib/blocks";
import { withBackendUrl } from "@/lib/media-url";

type P = Record<string, unknown>;
const media = (v: unknown) => withBackendUrl(str(v));

/** **word** becomes bold. */
function Rich({ text }: { text: string }) {
  return <>{bold(text).map((p, i) => (p.b ? <strong key={i} className="font-semibold text-[var(--text-primary)]">{p.t}</strong> : <span key={i}>{p.t}</span>))}</>;
}

function Heading({ eyebrow, title, description, center }: { eyebrow?: string; title?: string; description?: string; center?: boolean }) {
  if (!eyebrow && !title && !description) return null;
  return (
    <div className={`flex max-w-2xl flex-col gap-3 ${center ? "mx-auto items-center text-center" : ""}`}>
      {eyebrow && <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">{eyebrow}</span>}
      {title && <h2 className="text-3xl md:text-4xl">{title}</h2>}
      {description && <p className="text-base leading-relaxed text-[var(--text-secondary)]">{description}</p>}
    </div>
  );
}

function Body({ text, className = "", small = false }: { text: string; className?: string; small?: boolean }) {
  return (
    <div className={`space-y-3 leading-relaxed text-[var(--text-secondary)] ${small ? "text-sm" : ""} ${className}`}>
      {paragraphs(text).map((b, i) =>
        b.kind === "p" ? <p key={i}><Rich text={b.text} /></p> : (
          <ul key={i} className="list-disc space-y-1 pl-5">{b.items.map((it, j) => <li key={j}><Rich text={it} /></li>)}</ul>
        ),
      )}
    </div>
  );
}

function Buttons({ p, a = "primary", b = "secondary", center }: { p: P; a?: string; b?: string; center?: boolean }) {
  const l1 = str(p[`${a}Label`]), h1 = str(p[`${a}Href`]), l2 = str(p[`${b}Label`]), h2 = str(p[`${b}Href`]);
  if (!(l1 && h1) && !(l2 && h2)) return null;
  return (
    <div className={`mt-7 flex flex-wrap gap-3 ${center ? "justify-center" : ""}`}>
      {l1 && h1 && <SmartLink href={h1} className={buttonClass()}>{l1}</SmartLink>}
      {l2 && h2 && <SmartLink href={h2} className={buttonClass(true)}>{l2}</SmartLink>}
    </div>
  );
}

const box = "rounded-[var(--radius-card)] border border-[var(--border-subtle)] surface-raised p-5 shadow-[var(--shadow-soft)]";

function Hero({ p }: { p: P }) {
  const img = media(p.image), vid = media(p.video), center = str(p.align) === "center";
  const dark = Boolean(img || vid);
  return (
    <section className={`relative overflow-hidden ${dark ? "bg-slate-900 text-white" : "surface-sunken border-b border-[var(--border-subtle)]"}`}>
      {vid ? <video className="absolute inset-0 h-full w-full object-cover opacity-60" src={vid} poster={img || undefined} autoPlay muted loop playsInline /> : img ? <Image src={img} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" /> : null}
      {dark && <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-black/10" aria-hidden="true" />}
      <div className={`container-page relative py-14 md:py-18 ${center ? "text-center" : ""}`}>
        <div className={`max-w-3xl ${center ? "mx-auto" : ""}`}>
          {str(p.eyebrow) && <span className={`text-xs font-semibold uppercase tracking-[0.16em] ${dark ? "text-emerald-300" : "text-[var(--accent)]"}`}>{str(p.eyebrow)}</span>}
          <h1 className="mt-3 text-4xl md:text-5xl lg:text-6xl">{str(p.title)}</h1>
          {str(p.text) && <p className={`mt-5 text-lg leading-relaxed ${dark ? "text-white/85" : "text-[var(--text-secondary)]"}`}>{str(p.text)}</p>}
          <Buttons p={p} center={center} />
        </div>
      </div>
    </section>
  );
}

function TextBlock({ p }: { p: P }) {
  const style = str(p.style), center = str(p.align) === "center";
  if (style === "section") return <Heading eyebrow={str(p.eyebrow)} title={str(p.title)} description={str(p.body)} center={center} />;
  if (style === "sub") return <div className="space-y-4">{str(p.title) && <h3 className="text-xl font-semibold">{str(p.title)}</h3>}{str(p.body) && <Body text={str(p.body)} small />}</div>;
  if (style === "small") return <Body text={str(p.body)} small />;
  if (style === "note") return <p className="text-xs text-[var(--text-muted,var(--text-secondary))]"><Rich text={str(p.body)} /></p>;
  return (
    <div className={center ? "text-center" : ""}>
      <div className={`${str(p.width) === "wide" ? "max-w-5xl" : "max-w-3xl"} ${center ? "mx-auto" : ""}`}>
        {(str(p.eyebrow) || str(p.title)) && <div className="mb-6"><Heading eyebrow={str(p.eyebrow)} title={str(p.title)} center={center} /></div>}
        <Body text={str(p.body)} className={center ? "[&_ul]:inline-block [&_ul]:text-left" : ""} />
      </div>
    </div>
  );
}

function ImageBlock({ p }: { p: P }) {
  const w = { full: "max-w-none", wide: "max-w-none", narrow: "max-w-2xl" }[str(p.width, "wide")] ?? "max-w-none";
  const ratio = str(p.ratio, "auto");
  if (!str(p.image)) return null;
  return (
    <figure className={`mx-auto ${w}`}>
      <Image src={media(p.image)} alt={str(p.alt)} className="w-full rounded-[var(--radius-card)] object-cover" style={ratio !== "auto" ? { aspectRatio: ratio } : undefined} />
      {str(p.caption) && <figcaption className="mt-2 text-center text-sm text-[var(--text-muted)]">{str(p.caption)}</figcaption>}
    </figure>
  );
}

function VideoBlock({ p }: { p: P }) {
  const file = media(p.video), embed = embedUrl(str(p.embed));
  if (!file && !embed) return null;
  return (
    <figure>
      <div className="mx-auto max-w-4xl overflow-hidden rounded-[var(--radius-card)] bg-black">
        {file ? <video className="aspect-video w-full" src={file} poster={media(p.poster) || undefined} controls playsInline preload="metadata" /> : (
          <iframe className="aspect-video w-full" src={embed ?? ""} title={str(p.caption) || "Video"} allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" />
        )}
      </div>
      {str(p.caption) && <figcaption className="mt-2 text-center text-sm text-[var(--text-muted)]">{str(p.caption)}</figcaption>}
    </figure>
  );
}

function ImageText({ p, index }: { p: P; index: number }) {
  const side = str(p.side, "auto");
  const right = side === "right" || (side === "auto" && index % 2 === 0);
  const img = media(p.image), img2 = media(p.image2);
  return (
    <div className={`grid items-center gap-8 md:gap-14 ${img ? "md:grid-cols-2" : ""}`}>
      <div className={right ? "" : "md:order-2"}>
        {str(p.eyebrow) && <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">{str(p.eyebrow)}</span>}
        {str(p.title) && <h2 className="mt-2 text-3xl md:text-4xl">{str(p.title)}</h2>}
        {str(p.body) && <Body text={str(p.body)} className="mt-4" />}
        {str(p.buttonLabel) && str(p.buttonHref) && <div className="mt-6"><SmartLink href={str(p.buttonHref)} className={buttonClass()}>{str(p.buttonLabel)}</SmartLink></div>}
      </div>
      {img && (
        <div className={right ? "md:order-2" : ""}>
          {img2 ? (
            <div className="grid grid-cols-2 gap-4 self-start">
              <Image src={img} alt={str(p.alt)} className="aspect-[3/4] w-full rounded-[var(--radius-card)] object-cover shadow-[var(--shadow-lift)]" />
              <Image src={img2} alt="" className="mt-8 aspect-[3/4] w-full rounded-[var(--radius-card)] object-cover shadow-[var(--shadow-lift)]" />
            </div>
          ) : <Image src={img} alt={str(p.alt)} className="aspect-[4/3] w-full rounded-[var(--radius-card)] object-cover shadow-[var(--shadow-soft)]" />}
        </div>
      )}
    </div>
  );
}

function Cards({ p }: { p: P }) {
  const big = str(p.size) === "large";
  const cols = ({ "1": "", "2": "sm:grid-cols-2", "3": "sm:grid-cols-2 lg:grid-cols-3", "4": "sm:grid-cols-2 lg:grid-cols-4" } as Record<string, string>)[str(p.columns, "3")] ?? "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <div>
      {(str(p.eyebrow) || str(p.title) || str(p.description)) && <div className="mb-8"><Heading eyebrow={str(p.eyebrow)} title={str(p.title)} description={str(p.description)} /></div>}
      <ul className={`grid gap-4 ${cols}`}>
        {list<P>(p.items).map((c, i) => {
          const inner = (
            <>
              {str(c.image) && <Image src={media(c.image)} alt="" className={`${big ? "aspect-[16/9]" : "aspect-[4/3]"} w-full object-cover`} />}
              <span className={`flex flex-1 flex-col gap-1.5 ${big ? "p-7" : "p-5"}`}>
                {str(c.kicker) && (big && /^\d+$/.test(str(c.kicker))
                  ? <span className="font-[family-name:var(--font-display)] text-3xl font-semibold text-[var(--accent)]/30">{str(c.kicker)}</span>
                  : <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">{str(c.kicker)}</span>)}
                {str(c.title) && <span className={big ? "mt-1 text-xl font-semibold md:text-2xl" : "text-base font-semibold"}>{str(c.title)}</span>}
                {str(c.body) && <Body text={str(c.body)} small={!big} />}
                {str(c.footer) && <span className="mt-auto block border-t border-[var(--border-subtle)] pt-3 text-sm text-[var(--text-secondary)]"><Body text={str(c.footer)} small /></span>}
                {str(c.href) && <span className="mt-auto pt-2 text-sm font-medium text-[var(--accent)]">{str(c.linkLabel) || "Learn more"} →</span>}
              </span>
            </>
          );
          const cls = "surface-raised flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-soft)]";
          return <li key={i}>{str(c.href) ? <SmartLink href={str(c.href)} className={`${cls} transition hover:-translate-y-1 hover:border-[var(--accent)]/40`}>{inner}</SmartLink> : <div className={cls}>{inner}</div>}</li>;
        })}
      </ul>
    </div>
  );
}

function Stats({ p }: { p: P }) {
  const left = str(p.align) === "left";
  const n = list<P>(p.items).length;
  const cols = ({ "2": "sm:grid-cols-2", "3": "sm:grid-cols-2 lg:grid-cols-3", "4": "sm:grid-cols-2 lg:grid-cols-4" } as Record<string, string>)[str(p.columns)] ?? (n === 3 ? "sm:grid-cols-3" : "grid-cols-2 md:grid-cols-4");
  return (
    <div>
      {str(p.title) && <div className="mb-6"><Heading title={str(p.title)} center /></div>}
      <dl className={`grid gap-4 ${left ? "text-left" : "text-center"} ${cols}`}>
        {list<P>(p.items).map((s, i) => (
          <div key={i} className={`${box} ${left ? "" : "p-6"} flex flex-col-reverse justify-end`}>
            <dt className={`mt-1 text-[var(--text-secondary)] ${left ? "text-sm leading-relaxed" : "text-sm"}`}>{str(s.label)}</dt>
            <dd className={`${left ? "text-3xl font-bold" : "text-4xl font-semibold"} text-[var(--accent)]`}>{str(s.value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Faq({ p }: { p: P }) {
  return (
    <div className="mx-auto max-w-3xl">
      {str(p.title) && <div className="mb-8"><Heading title={str(p.title)} /></div>}
      <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-card)] border border-[var(--border-subtle)] surface-raised">
        {list<P>(p.items).map((q, i) => (
          <details key={i} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">{str(q.q)}<span className="text-[var(--accent)] transition group-open:rotate-45" aria-hidden="true">+</span></summary>
            <Body text={str(q.a)} className="mt-3" />
          </details>
        ))}
      </div>
    </div>
  );
}

function Gallery({ p }: { p: P }) {
  const cols = ({ "2": "grid-cols-1 sm:grid-cols-2", "3": "grid-cols-2 md:grid-cols-3", "4": "grid-cols-2 md:grid-cols-4" } as Record<string, string>)[str(p.columns, "3")] ?? "grid-cols-2 md:grid-cols-3";
  const imgs = list<P>(p.images).filter((g) => str(g.image));
  if (!imgs.length) return null;
  return (
    <div>
      {str(p.title) && <div className="mb-8"><Heading title={str(p.title)} /></div>}
      <div className={`grid gap-3 md:gap-4 ${cols}`}>
        {imgs.map((g, i) => <Image key={i} src={media(g.image)} alt={str(g.alt)} className="aspect-[4/3] w-full rounded-[var(--radius-card)] object-cover" />)}
      </div>
    </div>
  );
}

function Cta({ p }: { p: P }) {
  const dark = str(p.look) === "dark";
  return (
    <div className={`rounded-[var(--radius-card)] px-6 py-14 text-center md:px-12 ${dark ? "bg-[var(--color-ink-950)] text-white" : "bg-[var(--accent)] text-[var(--accent-foreground)]"}`}>
      <h2 className="mx-auto max-w-2xl text-3xl md:text-4xl">{str(p.title)}</h2>
      {str(p.text) && <p className={`mx-auto mt-3 max-w-2xl ${dark ? "text-white/70" : "opacity-90"}`}>{str(p.text)}</p>}
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {str(p.primaryLabel) && str(p.primaryHref) && <SmartLink href={str(p.primaryHref)} className={dark ? buttonClass() : "inline-flex h-11 items-center rounded-full bg-white px-6 font-medium text-slate-900 hover:bg-white/90"}>{str(p.primaryLabel)}</SmartLink>}
        {str(p.secondaryLabel) && str(p.secondaryHref) && <SmartLink href={str(p.secondaryHref)} className={`inline-flex h-11 items-center rounded-full border px-6 font-medium ${dark ? "border-white/25 text-white hover:border-white hover:bg-white/10" : "border-white/70 hover:bg-white/10"}`}>{str(p.secondaryLabel)}</SmartLink>}
      </div>
    </div>
  );
}

function Table({ p }: { p: P }) {
  const cells = (s: string) => s.split("|").map((c) => c.trim());
  const head = cells(str(p.head));
  const rows = str(p.rows).split("\n").map((r) => r.trim()).filter(Boolean).map(cells);
  const table = (
    <div className="overflow-x-auto rounded-[var(--radius-card)] border border-[var(--border-subtle)]">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <thead className="surface-sunken"><tr>{head.map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, ri) => <tr key={ri} className="border-t border-[var(--border-subtle)] align-top">{r.map((c, i) => <td key={i} className={`px-4 py-3 ${i === 0 ? "font-semibold" : "text-[var(--text-secondary)]"}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
  return str(p.title) ? <div className={box}><p className="mb-3 text-sm font-semibold">{str(p.title)}</p>{table}</div> : table;
}

function Bars({ p }: { p: P }) {
  const items = list<P>(p.items);
  const max = Number(p.max) > 0 ? Number(p.max) : Math.max(1, ...items.map((i) => Number(i.value) || 0));
  return (
    <div className={`${box} space-y-3`}>
      {str(p.title) && <p className="text-sm font-semibold">{str(p.title)}</p>}
      {items.map((it, i) => (
        <div key={i} className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[11rem_1fr_auto]">
          <span className="text-[var(--text-secondary)]">{str(it.label)}</span>
          <span className="h-3 overflow-hidden rounded-full bg-[var(--surface-sunken)]" role="img" aria-label={`${str(it.label)}: ${str(it.text)}`}>
            <span className="block h-full rounded-full bg-[var(--accent)]" style={{ width: `${Math.min(100, Math.max(2, ((Number(it.value) || 0) / max) * 100))}%` }} />
          </span>
          <span className="font-semibold tabular-nums">{str(it.text)}</span>
        </div>
      ))}
    </div>
  );
}

function Steps({ p }: { p: P }) {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {list<P>(p.items).map((s, i) => (
        <li key={i} className={`${box} h-full`}>
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">Step {String(i + 1).padStart(2, "0")}</span>
          <h4 className="mt-1 font-semibold">{str(s.title)}</h4>
          <div className="mt-1"><Body text={str(s.body)} small /></div>
        </li>
      ))}
    </ol>
  );
}

function Contact({ p }: { p: P }) {
  const img = media(p.image);
  return (
    <div className={`${box} h-fit space-y-4`}>
      {img && <Image src={img} alt={str(p.alt)} className="aspect-[16/9] w-full rounded-xl object-cover" />}
      {str(p.eyebrow) && <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">{str(p.eyebrow)}</span>}
      <div>
        <div className="text-2xl font-semibold">{str(p.name)}</div>
        {str(p.role) && <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{str(p.role)}</p>}
        {str(p.bio) && <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">{str(p.bio)}</p>}
      </div>
      <ul className="space-y-2 text-sm">
        {str(p.email) && <li className="flex items-center gap-2"><Icon name="mail" size={16} className="text-[var(--accent)]" /><a className="hover:underline" href={`mailto:${str(p.email)}`}>{str(p.email)}</a></li>}
        {str(p.phone) && <li className="flex items-center gap-2"><Icon name="phone" size={16} className="text-[var(--accent)]" /><a className="hover:underline" href={`tel:${str(p.phone).replace(/[^+\d]/g, "")}`}>{str(p.phone)}</a></li>}
        {str(p.address) && <li className="flex items-center gap-2"><Icon name="map-pin" size={16} className="text-[var(--accent)]" />{str(p.address)}</li>}
      </ul>
      {str(p.buttonLabel) && str(p.buttonHref) && <SmartLink href={str(p.buttonHref)} className={buttonClass()}>{str(p.buttonLabel)}</SmartLink>}
    </div>
  );
}

function AnchorNav({ p }: { p: P }) {
  return (
    <nav aria-label="On this page" className="sticky top-16 z-20 border-b border-[var(--border-subtle)] bg-[var(--surface)]/95 backdrop-blur">
      <div className="container-page flex gap-2 overflow-x-auto py-3">
        {list<P>(p.items).map((l, i) => (
          <a key={i} href={str(l.href)} className="shrink-0 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]">{str(l.label)}</a>
        ))}
      </div>
    </nav>
  );
}

const SPACE: Record<string, string> = { small: "h-6", medium: "h-12", large: "h-24" };
const ABOVE: Record<string, string> = { section: "pt-16 md:pt-24", group: "pt-10", tight: "pt-2" };
const BELOW: Record<string, string> = { section: "pb-16 md:pb-24", tight: "pb-2" };

/** Every block sits in this shell: an optional name to link to, an optional tint, and the chosen space above and below. */
function Shell({ p, id: blockId, children }: { p: P; id?: string; children: ReactNode }) {
  const above = ABOVE[str(p.above)] ?? "pt-10 md:pt-14";
  const below = BELOW[str(p.below)] ?? "pb-10 md:pb-14";
  const id = /^[A-Za-z0-9_-]+$/.test(str(p.anchor)) ? str(p.anchor) : undefined;
  return (
    <section id={id} data-block={blockId} className={`scroll-mt-28 ${str(p.tone) === "sunken" ? "surface-sunken" : ""}`}>
      <div className={`container-page ${above} ${below}`}>{children}</div>
    </section>
  );
}

/** Renders a page's blocks in order. `builtin` is the page's own content, shown where the "builtin" block sits. */
export function BlockRenderer({ blocks, builtin, parts }: { blocks: Block[]; builtin?: ReactNode; parts?: PagePart[] }) {
  let imageTextIndex = 0;
  return (
    <>
      {blocks.map((b) => {
        const p = b.props as P;
        switch (b.type) {
          case "builtin": {
            // one named section of the page's own content, or (with no name) all of it
            const part = str(p.part);
            if (!part) return <div key={b.id}>{builtin}</div>;
            const def = parts?.find((x) => x.id === part);
            if (!def) return null;
            if (p.bare && def.bare) return <Shell key={b.id} id={b.id} p={p}>{def.bare}</Shell>;
            return <div key={b.id} data-block={b.id}>{def.node}</div>;
          }
          case "hero": return <div key={b.id} data-block={b.id}><Hero p={p} /></div>;
          case "anchorNav": return <AnchorNav key={b.id} p={p} />;
          case "spacer": return <div key={b.id} className={SPACE[str(p.size, "medium")] ?? "h-12"} aria-hidden="true" />;
          default: break;
        }
        let inner: ReactNode = null;
        switch (b.type) {
          case "text": inner = <TextBlock p={p} />; break;
          case "image": inner = <ImageBlock p={p} />; break;
          case "video": inner = <VideoBlock p={p} />; break;
          case "imageText": inner = <ImageText p={p} index={imageTextIndex++} />; break;
          case "cards": inner = <Cards p={p} />; break;
          case "stats": inner = <Stats p={p} />; break;
          case "faq": inner = <Faq p={p} />; break;
          case "gallery": inner = <Gallery p={p} />; break;
          case "cta": inner = <Cta p={p} />; break;
          case "table": inner = <Table p={p} />; break;
          case "bars": inner = <Bars p={p} />; break;
          case "steps": inner = <Steps p={p} />; break;
          case "contact": inner = <Contact p={p} />; break;
          case "team": inner = <TeamBlock eyebrow={str(p.eyebrow)} title={str(p.title)} />; break;
          case "carousel":
            inner = <Carousel autoplay={p.autoplay !== "off"} source={str(p.source, "events")} count={Number(p.count) || 8} eyebrow={str(p.eyebrow)} title={str(p.title)} description={str(p.description)} viewAllLabel={str(p.viewAllLabel)} viewAllHref={str(p.viewAllHref)} />;
            break;
          default: return null;
        }
        return <Shell key={b.id} id={b.id} p={p}>{inner}</Shell>;
      })}
    </>
  );
}
