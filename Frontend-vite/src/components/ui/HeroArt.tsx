/**
 * Animated vector art for the page headers (Events, Blog, Newsletter, Consultancy, Careers).
 *
 * Inline SVG rather than a GIF: it stays sharp at any size, weighs a few KB,
 * takes the site's colours (so it follows light/dark), and stops moving for
 * anyone who has asked their device for reduced motion (see .ha-* in index.css).
 * Purely decorative: aria-hidden, no pointer events, and PageHero places it
 * beside the text on wide screens and BELOW the text on smaller ones, so it can
 * never sit on top of the words.
 */
export type HeroArtName = "events" | "blog" | "newsletter" | "consultancy" | "careers";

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

function Consultancy() {
  const bars = [
    { x: 138, h: 46, d: "0s" },
    { x: 176, h: 70, d: "0.25s" },
    { x: 214, h: 96, d: "0.5s" },
    { x: 252, h: 128, d: "0.75s" },
  ];
  return (
    <>
      <Backdrop />
      {/* dashboard card with bars that keep growing */}
      <g className="ha-float">
        <rect x="112" y="70" width="196" height="182" rx="16" className={card} strokeWidth="1.5" />
        <rect x="132" y="88" width="64" height="8" rx="4" className={accent} />
        <rect x="204" y="88" width="40" height="8" rx="4" className={line} opacity="0.7" />
        <path d="M132 232h156" className="stroke-[var(--border-strong)]" strokeWidth="1.5" />
        {bars.map((b) => (
          <rect key={b.x} x={b.x} y={232 - b.h} width="26" height={b.h} rx="6" className={`${accent} ha-grow`} opacity={b.x === 252 ? 1 : 0.4 + (b.x - 138) / 300} style={{ animationDelay: b.d }} />
        ))}
        <path d="M140 196 L190 168 L226 150 L270 112" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="ha-draw stroke-[var(--accent)]" />
      </g>
      {/* idea */}
      <g className="ha-bob">
        <circle cx="344" cy="86" r="26" className={accent} />
        <path d="M344 70a12 12 0 0 0-6 22v6h12v-6a12 12 0 0 0-6-22Z" className="fill-[var(--surface-raised)]" />
        <rect x="338" y="100" width="12" height="4" rx="2" className="fill-[var(--accent-foreground)]" opacity="0.8" />
      </g>
      {/* gears */}
      <g transform="translate(78 218)">
        <g className="ha-gear">
          <circle r="22" fill="none" strokeWidth="9" strokeDasharray="7 7.2" className="stroke-[var(--accent)]" />
          <circle r="16" className={card} strokeWidth="1.5" />
          <circle r="6" className={accent} />
        </g>
      </g>
      <g transform="translate(112 262)">
        <g className="ha-gear-rev">
          <circle r="14" fill="none" strokeWidth="7" strokeDasharray="5 5.6" className="stroke-[var(--border-strong)]" />
          <circle r="9" className={card} strokeWidth="1.5" />
          <circle r="3.5" className={line} />
        </g>
      </g>
      {/* target */}
      <g className="ha-swing">
        <circle cx="352" cy="214" r="30" className={card} strokeWidth="1.5" />
        <circle cx="352" cy="214" r="19" className={soft} />
        <circle cx="352" cy="214" r="8" className={accent} />
      </g>
      <Sparkle x={66} y={120} s={0.9} />
      <Sparkle x={398} y={150} s={0.7} d="0.9s" />
      <Sparkle x={196} y={40} s={0.6} d="1.5s" />
    </>
  );
}

function Careers() {
  return (
    <>
      <Backdrop />
      {/* briefcase */}
      <g className="ha-float">
        <path d="M184 112v-14a12 12 0 0 1 12-12h48a12 12 0 0 1 12 12v14" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-[var(--border-strong)]" />
        <rect x="124" y="112" width="192" height="130" rx="18" className={accent} />
        <path d="M124 166h192" className="stroke-[var(--accent-foreground)]" strokeWidth="2" opacity="0.35" />
        <rect x="200" y="154" width="40" height="26" rx="6" className="fill-[var(--surface-raised)]" />
        <rect x="214" y="162" width="12" height="10" rx="3" className={accent} />
      </g>
      {/* id badge on a lanyard */}
      <g className="ha-swing">
        <path d="M82 40v36" strokeWidth="4" className="stroke-[var(--accent)]" />
        <rect x="52" y="76" width="60" height="78" rx="9" className={card} strokeWidth="1.5" />
        <rect x="74" y="82" width="16" height="5" rx="2.5" className={line} />
        <circle cx="82" cy="108" r="12" className={soft} />
        <circle cx="82" cy="105" r="5" className={accent} />
        <path d="M71 120a11 11 0 0 1 22 0Z" className={accent} />
        <rect x="62" y="132" width="40" height="5" rx="2.5" className={line} opacity="0.8" />
        <rect x="68" y="142" width="28" height="4" rx="2" className={line} opacity="0.5" />
      </g>
      {/* CV with a magnifier sweeping over it */}
      <g className="ha-float-2">
        <rect x="318" y="176" width="78" height="96" rx="10" className={card} strokeWidth="1.5" />
        <circle cx="340" cy="200" r="9" className={soft} />
        <rect x="354" y="194" width="30" height="5" rx="2.5" className={accent} />
        <rect x="354" y="204" width="22" height="4" rx="2" className={line} opacity="0.7" />
        <rect x="330" y="222" width="56" height="4" rx="2" className={line} opacity="0.7" />
        <rect x="330" y="234" width="48" height="4" rx="2" className={line} opacity="0.7" />
        <rect x="330" y="246" width="52" height="4" rx="2" className={line} opacity="0.7" />
      </g>
      <g className="ha-scan">
        <circle cx="352" cy="226" r="17" fill="none" strokeWidth="4" className="stroke-[var(--accent)]" />
        <circle cx="352" cy="226" r="17" className={soft} opacity="0.35" />
        <path d="M364 238l14 14" strokeWidth="5" strokeLinecap="round" className="stroke-[var(--accent)]" />
      </g>
      {/* stairs with a star */}
      <g className="ha-float-2">
        {[0, 1, 2].map((i) => (
          <rect key={i} x={36 + i * 24} y={262 - (30 + i * 20)} width="20" height={30 + i * 20} rx="4" className={i === 2 ? accent : soft} opacity={i === 2 ? 1 : 0.9} />
        ))}
      </g>
      <g transform="translate(94 196)">
        <path d="M0-10 3-3 10 0 3 3 0 10-3 3-10 0-3-3Z" className={`${accent} ha-twinkle`} />
      </g>
      <Sparkle x={380} y={110} s={0.8} d="0.5s" />
      <Sparkle x={228} y={50} s={0.6} d="1.2s" />
    </>
  );
}

const ART = { events: Events, blog: Blog, newsletter: Newsletter, consultancy: Consultancy, careers: Careers } as const;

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
