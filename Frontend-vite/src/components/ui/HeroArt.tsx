/**
 * Animated vector art for the page headers (Events, Blog, Newsletter).
 *
 * Inline SVG rather than a GIF: it stays sharp at any size, weighs a few KB,
 * takes the site's colours (so it follows light/dark), and stops moving for
 * anyone who has asked their device for reduced motion (see .ha-* in index.css).
 * Purely decorative: aria-hidden, no pointer events, and PageHero places it
 * beside the text on wide screens and BELOW the text on smaller ones, so it can
 * never sit on top of the words.
 */
export type HeroArtName = "events" | "blog" | "newsletter";

const card = "fill-[var(--surface-raised)] stroke-[var(--border-strong)]";
const soft = "fill-[var(--accent-soft)]";
const accent = "fill-[var(--accent)]";
const line = "fill-[var(--border-strong)]";

function Backdrop() {
  return (
    <>
      <circle cx="220" cy="160" r="130" className={soft} opacity="0.9" />
      <circle cx="220" cy="160" r="150" fill="none" strokeWidth="1.5" strokeDasharray="3 9" strokeLinecap="round" className="ha-spin stroke-[var(--accent)]" opacity="0.45" />
      <circle cx="220" cy="160" r="104" fill="none" strokeWidth="1" strokeDasharray="2 7" strokeLinecap="round" className="ha-spin-rev stroke-[var(--border-strong)]" />
    </>
  );
}

function Sparkle({ x, y, s = 1, d = "0s" }: { x: number; y: number; s?: number; d?: string }) {
  // position on the outer <g> (an attribute), the twinkle on the inner path (CSS), so the animation cannot move it
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0-9 2.2-2.2 9 0 2.2 2.2 0 9-2.2 2.2-9 0-2.2-2.2Z" className={`${accent} ha-twinkle`} style={{ animationDelay: d }} />
    </g>
  );
}

function Events() {
  return (
    <>
      <Backdrop />
      {/* calendar */}
      <g className="ha-float">
        <rect x="112" y="68" width="190" height="184" rx="18" className={card} strokeWidth="1.5" />
        <path d="M112 86a18 18 0 0 1 18-18h154a18 18 0 0 1 18 18v32H112Z" className={accent} />
        <rect x="150" y="54" width="10" height="26" rx="5" className={line} />
        <rect x="254" y="54" width="10" height="26" rx="5" className={line} />
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3].map((c) => {
            const hot = r === 1 && c === 2;
            return (
              <rect key={`${r}${c}`} x={134 + c * 42} y={134 + r * 29} width="26" height="18" rx="5"
                className={hot ? `${accent} ha-pulse` : line} opacity={hot ? 1 : 0.55} />
            );
          }),
        )}
      </g>
      {/* location pin */}
      <g className="ha-bob">
        <path d="M338 60c-17 0-30 13-30 29 0 21 30 49 30 49s30-28 30-49c0-16-13-29-30-29Z" className={accent} />
        <circle cx="338" cy="89" r="11" className="fill-[var(--surface-raised)]" />
      </g>
      <ellipse cx="338" cy="146" rx="16" ry="4" className="ha-shadow fill-[var(--border-strong)]" />
      {/* people */}
      <g className="ha-float-2">
        {[
          [70, 214],
          [100, 244],
          [60, 262],
        ].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y - 10} r="9" className={i === 1 ? accent : line} />
            <path d={`M${x - 15} ${y + 16}a15 15 0 0 1 30 0Z`} className={i === 1 ? accent : line} opacity={i === 1 ? 1 : 0.8} />
          </g>
        ))}
      </g>
      {/* ticket */}
      <g className="ha-swing">
        <path d="M312 214h66a8 8 0 0 1 8 8v10a9 9 0 0 0 0 18v10a8 8 0 0 1-8 8h-66a8 8 0 0 1-8-8v-10a9 9 0 0 0 0-18v-10a8 8 0 0 1 8-8Z" className={card} strokeWidth="1.5" />
        <path d="M336 224v42" stroke="var(--border-strong)" strokeWidth="2" strokeDasharray="3 4" />
        <rect x="346" y="232" width="28" height="5" rx="2.5" className={line} />
        <rect x="346" y="244" width="20" height="5" rx="2.5" className={accent} />
      </g>
      <Sparkle x={60} y={120} s={0.9} />
      <Sparkle x={386} y={170} s={0.7} d="0.8s" />
      <Sparkle x={200} y={36} s={0.6} d="1.4s" />
    </>
  );
}

function Blog() {
  return (
    <>
      <Backdrop />
      {/* back card */}
      <g className="ha-float-2">
        <rect x="86" y="92" width="170" height="150" rx="14" className={card} strokeWidth="1.5" transform="rotate(-7 171 167)" />
      </g>
      {/* front article */}
      <g className="ha-float">
        <rect x="132" y="62" width="190" height="196" rx="16" className={card} strokeWidth="1.5" />
        <rect x="152" y="84" width="150" height="62" rx="9" className={soft} />
        <path d="M152 138l34-30 26 20 22-16 32 26v8H152Z" className={accent} opacity="0.75" />
        <circle cx="276" cy="104" r="8" className={accent} />
        <rect x="152" y="160" width="110" height="9" rx="4.5" className={accent} />
        <rect x="152" y="180" width="150" height="6" rx="3" className={line} opacity="0.7" />
        <rect x="152" y="194" width="140" height="6" rx="3" className={line} opacity="0.7" />
        <rect x="152" y="208" width="120" height="6" rx="3" className={line} opacity="0.7" />
        {/* a line being written */}
        <path d="M152 232c12-8 22 8 34 0s22 8 34 0 22 8 34 0" fill="none" strokeWidth="3" strokeLinecap="round" className="ha-draw stroke-[var(--accent)]" />
      </g>
      {/* pen */}
      <g className="ha-write">
        <path d="M0 0l9-9 36-36 9 9-36 36Z" transform="translate(300 232)" className={accent} />
        <path d="M300 232l-4 13 13-4Z" className="fill-[var(--text-primary)]" />
      </g>
      {/* speech bubble */}
      <g className="ha-bob">
        <path d="M330 74h50a12 12 0 0 1 12 12v26a12 12 0 0 1-12 12h-30l-14 14v-14h-6a12 12 0 0 1-12-12V86a12 12 0 0 1 12-12Z" className={card} strokeWidth="1.5" />
        <circle cx="338" cy="99" r="3.5" className={accent} />
        <circle cx="354" cy="99" r="3.5" className={accent} opacity="0.7" />
        <circle cx="370" cy="99" r="3.5" className={accent} opacity="0.45" />
      </g>
      {/* bookmark */}
      <g className="ha-swing">
        <path d="M84 176h30v52l-15-11-15 11Z" className={accent} />
      </g>
      <Sparkle x={70} y={110} s={0.8} d="0.4s" />
      <Sparkle x={396} y={196} s={0.7} d="1s" />
    </>
  );
}

function Newsletter() {
  return (
    <>
      <Backdrop />
      {/* letter rising from the envelope */}
      <g className="ha-rise">
        <rect x="150" y="96" width="140" height="120" rx="10" className={card} strokeWidth="1.5" />
        <rect x="168" y="114" width="70" height="9" rx="4.5" className={accent} />
        <rect x="168" y="134" width="104" height="6" rx="3" className={line} opacity="0.7" />
        <rect x="168" y="148" width="92" height="6" rx="3" className={line} opacity="0.7" />
        <rect x="168" y="162" width="100" height="6" rx="3" className={line} opacity="0.7" />
      </g>
      {/* envelope */}
      <g className="ha-float">
        <path d="M118 150h204a10 10 0 0 1 10 10v92a10 10 0 0 1-10 10H118a10 10 0 0 1-10-10v-92a10 10 0 0 1 10-10Z" className={card} strokeWidth="1.5" />
        <path d="M108 168l112 70 112-70v-8a10 10 0 0 0-10-10H118a10 10 0 0 0-10 10Z" className={soft} opacity="0.85" />
        <path d="M108 262l82-62M332 262l-82-62" fill="none" strokeWidth="1.5" className="stroke-[var(--border-strong)]" />
        <g className="ha-flap">
          <path d="M108 152l112 80 112-80a10 10 0 0 0-10-8H118a10 10 0 0 0-10 8Z" className={accent} />
        </g>
      </g>
      {/* paper plane */}
      <g transform="translate(86 74)">
      <g className="ha-fly">
        <path d="M0 0l36 -14-10 34-8-14Z" className={card} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M18 6l18-20" fill="none" strokeWidth="1.5" className="stroke-[var(--accent)]" />
        <path d="M0 0l26 6-8 0Z" className={accent} />
      </g>
      </g>
      <path d="M44 78c38 6 52 40 96 30" fill="none" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 8" className="ha-march stroke-[var(--accent)]" opacity="0.6" />
      <g className="ha-bob">
        <circle cx="364" cy="92" r="22" className={accent} />
        <text x="364" y="100" textAnchor="middle" fontSize="24" fontWeight="700" className="fill-[var(--accent-foreground)]">@</text>
      </g>
      <Sparkle x={70} y={200} s={0.8} d="0.6s" />
      <Sparkle x={396} y={210} s={0.8} d="0.2s" />
      <Sparkle x={250} y={44} s={0.6} d="1.2s" />
    </>
  );
}

const ART = { events: Events, blog: Blog, newsletter: Newsletter } as const;

export function HeroArt({ name, className = "" }: { name: HeroArtName; className?: string }) {
  const Art = ART[name];
  return (
    <svg
      viewBox="0 0 440 320"
      role="presentation"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none select-none ${className}`}
    >
      <Art />
    </svg>
  );
}
