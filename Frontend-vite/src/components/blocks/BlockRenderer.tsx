import type { ReactNode } from "react";
import { AppImage as Image } from "@/components/ui/AppImage";
import { Carousel } from "@/components/blocks/Carousel";
import { SmartLink, buttonClass } from "@/components/blocks/SmartLink";
import { embedUrl, list, paragraphs, str, type Block } from "@/lib/blocks";
import { withBackendUrl } from "@/lib/media-url";

type P = Record<string, unknown>;

function Heading({ eyebrow, title, description, center }: { eyebrow?: string; title?: string; description?: string; center?: boolean }) {
  if (!eyebrow && !title && !description) return null;
  return (
    <div className={`mb-8 max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      {eyebrow && <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">{eyebrow}</span>}
      {title && <h2 className="mt-2 text-3xl md:text-4xl">{title}</h2>}
      {description && <p className="mt-3 text-[var(--text-secondary)]">{description}</p>}
    </div>
  );
}

function Body({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={`space-y-4 leading-relaxed text-[var(--text-secondary)] ${className}`}>
      {paragraphs(text).map((b, i) =>
        b.kind === "p" ? <p key={i}>{b.text}</p> : (
          <ul key={i} className="list-disc space-y-1.5 pl-5">{b.items.map((it, j) => <li key={j}>{it}</li>)}</ul>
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

const media = (v: unknown) => withBackendUrl(str(v));

function Hero({ p }: { p: P }) {
  const img = media(p.image), vid = media(p.video), center = str(p.align) === "center";
  const dark = Boolean(img || vid);
  return (
    <section className={`relative overflow-hidden ${dark ? "bg-slate-900 text-white" : "surface-sunken border-b border-[var(--border-subtle)]"}`}>
      {vid ? <video className="absolute inset-0 h-full w-full object-cover opacity-60" src={vid} poster={img || undefined} autoPlay muted loop playsInline /> : img ? <Image src={img} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" /> : null}
      {dark && <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-black/10" aria-hidden="true" />}
      <div className={`container-page relative py-16 md:py-24 ${center ? "text-center" : ""}`}>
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
  const center = str(p.align) === "center";
  return (
    <section className="py-10 md:py-14">
      <div className={`container-page ${center ? "text-center" : ""}`}>
        <div className={`${str(p.width) === "wide" ? "max-w-5xl" : "max-w-3xl"} ${center ? "mx-auto" : ""}`}>
          <Heading eyebrow={str(p.eyebrow)} title={str(p.title)} center={center} />
          <Body text={str(p.body)} className={center ? "[&_ul]:inline-block [&_ul]:text-left" : ""} />
        </div>
      </div>
    </section>
  );
}

function ImageBlock({ p }: { p: P }) {
  const w = { full: "max-w-none", wide: "max-w-5xl", narrow: "max-w-2xl" }[str(p.width, "wide")] ?? "max-w-5xl";
  if (!str(p.image)) return null;
  return (
    <section className="py-8 md:py-10">
      <figure className={`container-page ${str(p.width) === "full" ? "" : ""}`}>
        <div className={`mx-auto ${w}`}>
          <Image src={media(p.image)} alt={str(p.alt)} className="w-full rounded-[var(--radius-card)] object-cover" />
          {str(p.caption) && <figcaption className="mt-2 text-center text-sm text-[var(--text-muted)]">{str(p.caption)}</figcaption>}
        </div>
      </figure>
    </section>
  );
}

function VideoBlock({ p }: { p: P }) {
  const file = media(p.video), embed = embedUrl(str(p.embed));
  if (!file && !embed) return null;
  return (
    <section className="py-8 md:py-10">
      <figure className="container-page">
        <div className="mx-auto max-w-4xl overflow-hidden rounded-[var(--radius-card)] bg-black">
          {file ? <video className="aspect-video w-full" src={file} poster={media(p.poster) || undefined} controls playsInline preload="metadata" /> : (
            <iframe className="aspect-video w-full" src={embed ?? ""} title={str(p.caption) || "Video"} allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" />
          )}
        </div>
        {str(p.caption) && <figcaption className="mt-2 text-center text-sm text-[var(--text-muted)]">{str(p.caption)}</figcaption>}
      </figure>
    </section>
  );
}

function ImageText({ p, index }: { p: P; index: number }) {
  const side = str(p.side, "auto");
  const right = side === "right" || (side === "auto" && index % 2 === 0);
  const img = media(p.image);
  return (
    <section className="py-10 md:py-14">
      <div className={`container-page grid items-center gap-8 md:gap-14 ${img ? "md:grid-cols-2" : ""}`}>
        <div className={right ? "" : "md:order-2"}>
          {str(p.eyebrow) && <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">{str(p.eyebrow)}</span>}
          {str(p.title) && <h2 className="mt-2 text-3xl md:text-4xl">{str(p.title)}</h2>}
          {str(p.body) && <Body text={str(p.body)} className="mt-4" />}
          {str(p.buttonLabel) && str(p.buttonHref) && <div className="mt-6"><SmartLink href={str(p.buttonHref)} className={buttonClass()}>{str(p.buttonLabel)}</SmartLink></div>}
        </div>
        {img && (
          <div className={right ? "md:order-2" : ""}>
            <Image src={img} alt={str(p.alt)} className="aspect-[4/3] w-full rounded-[var(--radius-card)] object-cover shadow-[var(--shadow-soft)]" />
          </div>
        )}
      </div>
    </section>
  );
}

function Cards({ p }: { p: P }) {
  const cols = ({ "2": "sm:grid-cols-2", "3": "sm:grid-cols-2 lg:grid-cols-3", "4": "sm:grid-cols-2 lg:grid-cols-4" } as Record<string, string>)[str(p.columns, "3")] ?? "sm:grid-cols-2 lg:grid-cols-3";
  const items = list<P>(p.items);
  return (
    <section className="py-10 md:py-14">
      <div className="container-page">
        <Heading eyebrow={str(p.eyebrow)} title={str(p.title)} description={str(p.description)} />
        <ul className={`grid gap-5 ${cols}`}>
          {items.map((c, i) => {
            const inner = (
              <>
                {str(c.image) && <Image src={media(c.image)} alt="" className="aspect-[16/10] w-full object-cover" />}
                <span className="flex flex-1 flex-col gap-2 p-5">
                  {str(c.title) && <span className="text-lg font-semibold">{str(c.title)}</span>}
                  {str(c.body) && <span className="text-sm leading-relaxed text-[var(--text-secondary)]">{str(c.body)}</span>}
                  {str(c.href) && <span className="mt-auto pt-2 text-sm font-medium text-[var(--accent)]">{str(c.linkLabel) || "Learn more"} →</span>}
                </span>
              </>
            );
            const cls = "surface-raised flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-soft)]";
            return (
              <li key={i}>
                {str(c.href) ? <SmartLink href={str(c.href)} className={`${cls} transition hover:-translate-y-1 hover:border-[var(--accent)]/40`}>{inner}</SmartLink> : <div className={cls}>{inner}</div>}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Stats({ p }: { p: P }) {
  const items = list<P>(p.items);
  return (
    <section className="py-10 md:py-14">
      <div className="container-page">
        <Heading title={str(p.title)} center />
        <dl className="grid grid-cols-2 gap-6 text-center md:grid-cols-4">
          {items.map((s, i) => (
            <div key={i} className="surface-raised rounded-[var(--radius-card)] border border-[var(--border-subtle)] p-6">
              <dt className="order-2 mt-1 text-sm text-[var(--text-secondary)]">{str(s.label)}</dt>
              <dd className="text-4xl font-semibold text-[var(--accent)]">{str(s.value)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Faq({ p }: { p: P }) {
  return (
    <section className="py-10 md:py-14">
      <div className="container-page">
        <div className="mx-auto max-w-3xl">
          <Heading title={str(p.title)} />
          <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-card)] border border-[var(--border-subtle)] surface-raised">
            {list<P>(p.items).map((q, i) => (
              <details key={i} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {str(q.q)}<span className="text-[var(--accent)] transition group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <Body text={str(q.a)} className="mt-3" />
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Gallery({ p }: { p: P }) {
  const cols = ({ "2": "grid-cols-1 sm:grid-cols-2", "3": "grid-cols-2 md:grid-cols-3", "4": "grid-cols-2 md:grid-cols-4" } as Record<string, string>)[str(p.columns, "3")] ?? "grid-cols-2 md:grid-cols-3";
  const imgs = list<P>(p.images).filter((g) => str(g.image));
  if (!imgs.length) return null;
  return (
    <section className="py-10 md:py-14">
      <div className="container-page">
        <Heading title={str(p.title)} />
        <div className={`grid gap-3 md:gap-4 ${cols}`}>
          {imgs.map((g, i) => <Image key={i} src={media(g.image)} alt={str(g.alt)} className="aspect-[4/3] w-full rounded-[var(--radius-card)] object-cover" />)}
        </div>
      </div>
    </section>
  );
}

function Cta({ p }: { p: P }) {
  return (
    <section className="py-10 md:py-14">
      <div className="container-page">
        <div className="rounded-[var(--radius-card)] bg-[var(--accent)] px-6 py-12 text-center text-[var(--accent-foreground)] md:px-12">
          <h2 className="mx-auto max-w-2xl text-3xl md:text-4xl">{str(p.title)}</h2>
          {str(p.text) && <p className="mx-auto mt-3 max-w-2xl opacity-90">{str(p.text)}</p>}
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {str(p.primaryLabel) && str(p.primaryHref) && <SmartLink href={str(p.primaryHref)} className="inline-flex h-11 items-center rounded-full bg-white px-6 font-medium text-slate-900 hover:bg-white/90">{str(p.primaryLabel)}</SmartLink>}
            {str(p.secondaryLabel) && str(p.secondaryHref) && <SmartLink href={str(p.secondaryHref)} className="inline-flex h-11 items-center rounded-full border border-white/70 px-6 font-medium hover:bg-white/10">{str(p.secondaryLabel)}</SmartLink>}
          </div>
        </div>
      </div>
    </section>
  );
}

const SPACE: Record<string, string> = { small: "h-6", medium: "h-12", large: "h-24" };

/** Renders a page's blocks in order. `builtin` is the page's own content, shown where the "builtin" block sits. */
export function BlockRenderer({ blocks, builtin }: { blocks: Block[]; builtin?: ReactNode }) {
  let imageTextIndex = 0;
  return (
    <>
      {blocks.map((b) => {
        const p = b.props as P;
        switch (b.type) {
          case "builtin": return <div key={b.id}>{builtin}</div>;
          case "hero": return <Hero key={b.id} p={p} />;
          case "text": return <TextBlock key={b.id} p={p} />;
          case "image": return <ImageBlock key={b.id} p={p} />;
          case "video": return <VideoBlock key={b.id} p={p} />;
          case "imageText": return <ImageText key={b.id} p={p} index={imageTextIndex++} />;
          case "cards": return <Cards key={b.id} p={p} />;
          case "stats": return <Stats key={b.id} p={p} />;
          case "faq": return <Faq key={b.id} p={p} />;
          case "gallery": return <Gallery key={b.id} p={p} />;
          case "cta": return <Cta key={b.id} p={p} />;
          case "carousel":
            return <Carousel key={b.id} source={str(p.source, "events")} count={Number(p.count) || 8} eyebrow={str(p.eyebrow)} title={str(p.title)} description={str(p.description)} viewAllLabel={str(p.viewAllLabel)} viewAllHref={str(p.viewAllHref)} />;
          case "spacer": return <div key={b.id} className={SPACE[str(p.size, "medium")] ?? "h-12"} aria-hidden="true" />;
          default: return null;
        }
      })}
    </>
  );
}
