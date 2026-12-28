import type { ReactNode } from "react";
import { EditablePage } from "@/components/blocks/EditablePage";
import { Helmet } from "react-helmet-async";
import MarketingShell from "@/components/site/MarketingShell";
import { AppImage as Image } from "@/components/ui/AppImage";
import { Icon } from "@/components/ui/Icon";
import { PageHero, Section, SectionHeader } from "@/components/ui/Section";

const PHONE = "+65 9237 7656";
const EMAIL = "vkumar@aia.com.sg";

const SECTIONS = [
  ["protection", "Life protection"],
  ["clients", "What clients adopt"],
  ["claims", "Claims data"],
  ["will", "Wills"],
  ["lpa", "LPA & AMD"],
  ["cpf", "CPF & retirement"],
  ["general", "General insurance"],
  ["contact", "Talk to us"],
] as const;

/** Plain anchor styled like ButtonLink: in-page #links and mailto: links need a real <a>, not a router Link. */
const Btn = ({ href, secondary, children }: { href: string; secondary?: boolean; children: ReactNode }) => (
  <a
    href={href}
    className={`inline-flex h-11 items-center justify-center whitespace-nowrap rounded-full px-6 text-[0.9375rem] font-medium transition-all duration-200 ${
      secondary
        ? "border border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
        : "bg-[var(--accent)] text-[var(--accent-foreground)] shadow-[var(--shadow-soft)] hover:bg-[var(--accent-hover)]"
    }`}
  >
    {children}
  </a>
);

const IMG = "/Images/life";
/** A picture with rounded corners that fills its width and keeps one shape whatever the source size. */
const Photo = ({ name, alt, className = "" }: { name: string; alt: string; className?: string }) => (
  <Image src={`${IMG}/${name}.jpg`} alt={alt} className={`w-full rounded-[var(--radius-card)] object-cover ${className}`} />
);
/** A card with a picture across its top. */
const PhotoItem = ({ name, alt, t, b }: { name: string; alt: string; t: string; b: string }) => (
  <div className="flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] surface-raised shadow-[var(--shadow-soft)]">
    <Image src={`${IMG}/${name}.jpg`} alt={alt} className="aspect-[4/3] w-full object-cover" />
    <div className="p-5">
      <h4 className="font-semibold">{t}</h4>
      <P className="mt-1">{b}</P>
    </div>
  </div>
);

const Box = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-[var(--radius-card)] border border-[var(--border-subtle)] surface-raised p-5 shadow-[var(--shadow-soft)] ${className}`}>{children}</div>
);
const H3 = ({ children }: { children: ReactNode }) => <h3 className="text-xl font-semibold">{children}</h3>;
const P = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <p className={`text-sm leading-relaxed text-[var(--text-secondary)] ${className}`}>{children}</p>
);
const Source = ({ children }: { children: ReactNode }) => <p className="mt-4 text-xs text-[var(--text-muted,var(--text-secondary))]">Source: {children}</p>;
const Stat = ({ n, label }: { n: string; label: string }) => (
  <Box>
    <div className="text-3xl font-bold text-[var(--accent)]">{n}</div>
    <P className="mt-1">{label}</P>
  </Box>
);
const Steps = ({ items }: { items: [string, string][] }) => (
  <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    {items.map(([t, b], i) => (
      <li key={t}>
        <Box className="h-full">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">Step {String(i + 1).padStart(2, "0")}</span>
          <h4 className="mt-1 font-semibold">{t}</h4>
          <P className="mt-1">{b}</P>
        </Box>
      </li>
    ))}
  </ol>
);
/** A horizontal bar row: label, a bar sized by value/max, and the value text. */
const Bar = ({ label, value, max, text }: { label: string; value: number; max: number; text: string }) => (
  <div className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[11rem_1fr_auto]">
    <span className="text-[var(--text-secondary)]">{label}</span>
    <span className="h-3 overflow-hidden rounded-full bg-[var(--surface-sunken)]" role="img" aria-label={`${label}: ${text}`}>
      <span className="block h-full rounded-full bg-[var(--accent)]" style={{ width: `${Math.max(2, (value / max) * 100)}%` }} />
    </span>
    <span className="font-semibold tabular-nums">{text}</span>
  </div>
);
const Table = ({ head, rows }: { head: string[]; rows: string[][] }) => (
  <div className="overflow-x-auto rounded-[var(--radius-card)] border border-[var(--border-subtle)]">
    <table className="w-full min-w-[40rem] text-left text-sm">
      <thead className="surface-sunken">
        <tr>{head.map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r[0]} className="border-t border-[var(--border-subtle)] align-top">
            {r.map((c, i) => <td key={i} className={`px-4 py-3 ${i === 0 ? "font-semibold" : "text-[var(--text-secondary)]"}`}>{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
const Grid = ({ cols = 3, children }: { cols?: 2 | 3 | 4; children: ReactNode }) => (
  <div className={`grid gap-4 sm:grid-cols-2 ${cols === 3 ? "lg:grid-cols-3" : cols === 4 ? "lg:grid-cols-4" : ""}`}>{children}</div>
);
const Item = ({ t, b }: { t: string; b: string }) => (
  <Box className="h-full">
    <h4 className="font-semibold">{t}</h4>
    <P className="mt-1">{b}</P>
  </Box>
);

export default function LifePage() {
  return (
    <MarketingShell>
      <EditablePage slug="life">
      <Helmet>
        <title>Life — SingAdvisor</title>
        <meta name="description" content="Life protection, wills, LPA, AMD, CPF, retirement and general insurance in Singapore: plain-English guides, claims data and what other clients choose." />
      </Helmet>

      <PageHero
        eyebrow="Life"
        title="Protect your family, your income and your legacy"
        description="Life cover, wills, Lasting Power of Attorney, CPF and retirement planning, explained in plain English with Singapore data. By Venkat Kumar, Director, AIA, Wealthify Vision Financial."
      >
        <div className="flex flex-wrap gap-3">
          <Btn href="#contact">Book a complimentary review</Btn>
          <Btn href="#protection" secondary>Start reading</Btn>
        </div>
      </PageHero>

      <nav aria-label="On this page" className="sticky top-16 z-20 border-b border-[var(--border-subtle)] bg-[var(--surface)]/95 backdrop-blur">
        <div className="container-page flex gap-2 overflow-x-auto py-3">
          {SECTIONS.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="shrink-0 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]">{label}</a>
          ))}
        </div>
      </nav>

      {/* ---------------- 1 PROTECTION ---------------- */}
      <Section id="protection" className="scroll-mt-28">
        <SectionHeader eyebrow="Part 1" title="Life protection" description="Understanding the need, and your plan options." />
        <Photo name="consultation" alt="An adviser going through a life protection plan with a couple at a table" className="mt-8 aspect-[16/7]" />

        <div className="mt-10 space-y-12">
          <div className="space-y-4">
            <H3>Why life cover matters: the protection gap</H3>
            <P>The Life Insurance Association (LIA) found in 2022 that most working adults in Singapore are underinsured.</P>
            <Grid cols={4}>
              <Stat n="21%" label="mortality protection gap for working adults" />
              <Stat n="74%" label="critical illness protection gap, down from 81% in 2017" />
              <Stat n="9–10×" label="annual income recommended for death cover" />
              <Stat n="4×" label="annual income recommended for critical illness (CI) cover" />
            </Grid>
            <P>Average CI cover per policyholder is S$193,300, only about 2.1 times annual income.</P>
            <Source>LIA Singapore, Protection Gap Study 2022 (economically active adults).</Source>
          </div>

          <div className="space-y-4">
            <H3>What life cover protects</H3>
            <Grid cols={4}>
              <PhotoItem name="couple-park" alt="A couple sitting together in a park" t="Death" b="Lump sum to your family if you die while covered." />
              <PhotoItem name="recovery" alt="A man walking between parallel bars during physiotherapy" t="Total and Permanent Disability" b="Lump sum if you can never work again." />
              <PhotoItem name="doctor" alt="A doctor showing a scan to a patient" t="Critical Illness" b="Pays on cancer, heart attack, stroke and more." />
              <PhotoItem name="health-papers" alt="A stethoscope resting on medical papers" t="Terminal Illness" b="Advance payout with 12 months or less to live." />
            </Grid>
          </div>

          <div className="space-y-4">
            <H3>Primary risks to cover from age 1 to 100</H3>
            <P>The biggest threat to your finances changes across six life stages.</P>
            <Table
              head={["Age and stage", "Primary risks", "Singapore protection to build"]}
              rows={[
                ["1–17 Childhood", "Hospital bills; childhood and early critical illness", "MediShield Life from birth; hospital plan; child CI rider"],
                ["18–29 Starting out", "Accidents; early CI while young and healthy", "IP on MediShield Life; early CI rider; CPF DPS from age 21"],
                ["30–44 Family building", "Death, TPD or CI with young dependants and a mortgage", "Whole life multiplier and term; CI riders; HPS; CareShield Life from 30"],
                ["45–59 Peak earning", "CI peaks at 51–55; income stops during recovery", "Top up CI cover; finish limited-pay premiums before 60"],
                ["60–84 Retirement", "Severe disability; care costs about S$3,000 a month", "CareShield Life pays S$662 a month (2025); supplement the gap"],
                ["85–100 Longevity", "Long care needs; final expenses; leaving a legacy", "Lifelong cover; CPF nomination; will and lasting power of attorney"],
              ]}
            />
            <Source>CPF Board (DPS, HPS); MOH (CareShield Life); LIA; Singlife Long-Term Care White Paper 2025.</Source>
          </div>

          <div className="space-y-4">
            <H3>Your life plan options at a glance</H3>
            <P>Four common ways Singaporeans build life protection.</P>
            <Table
              head={["Plan", "How it works", "Cost", "Cash value", "Best for"]}
              rows={[
                ["Whole life", "Lifelong cover; CI riders; death and TPD multiplier up to 10×", "Higher; fixed limited premium", "Builds cash value", "Lifelong protection, family and legacy"],
                ["Term life", "High cover for a fixed period, e.g. to age 65", "Lowest per dollar of cover", "None", "Maximise cover while debts and dependants are high"],
                ["Universal life", "Lifelong cover with flexible premiums and sum assured", "Flexible; can be single premium", "Accumulated value may grow", "Long-term high cover and estate planning"],
                ["Investment-linked", "Life cover plus units in market-linked funds", "Part premium invested; fees apply", "Market-linked; not guaranteed", "Protection with wealth accumulation"],
              ]}
            />
            <P>Actual premiums and values depend on age, health, product and insurer. Always review the product summary and policy illustration.</P>
          </div>

          <div className="space-y-4">
            <H3>What to look for in a whole life plan</H3>
            <P>Modern features, using GREAT Life Multiplier as an example.</P>
            <Grid>
              <Item t="Multiplier up to 10×" b="Boost death and CI cover by 3×, 5×, 8× or 10× of the basic sum assured to age 65, 75 or 85." />
              <Item t="CI Multiplier Rider" b="Adds major critical illness cover, including angioplasty and other coronary treatment." />
              <Item t="Early & Intermediate CI" b="Pays at earlier illness stages, with special and benign tumour benefits." />
              <Item t="Premium Waiver" b="Future premiums waived on a covered illness, so your cover stays in force." />
              <Item t="Parent Care Rider" b="Extends critical illness cover to your parents as well." />
              <Item t="Limited Pay, Lifelong Cover" b="Pay over 15 to 30 years, then cover continues. Par fund bonuses are not guaranteed." />
            </Grid>
            <Source>GREAT Life Multiplier product page, Great Eastern, correct as at 17 August 2026.</Source>
          </div>
        </div>
      </Section>

      {/* ---------------- 2 CLIENTS ---------------- */}
      <Section id="clients" tone="sunken" className="scroll-mt-28">
        <SectionHeader eyebrow="Part 2" title="What other clients are adopting" description="Three representative profiles and the structures they chose. These are illustrative profiles, not real clients." />
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {[
            { img: "young-family", alt: "A couple holding their baby at home", t: "Case 1: Young family", who: ["Couple aged 32 and 30, with a first child", "Outstanding HDB loan: S$450,000", "Combined income: S$9,000 a month"], did: ["Whole life base S$150,000 with a 5× multiplier to age 75", "Early and intermediate CI rider", "Term top-up of S$300,000 to age 65"], stats: [["S$1.05m", "total death cover"], ["S$750k", "CI cover while the child is dependent"]] },
            { img: "breadwinner", alt: "A contractor in a hard hat reading building plans", t: "Case 2: Sole breadwinner", who: ["Self-employed renovation contractor, age 45", "Sole breadwinner; two children in secondary school", "Income: S$7,000 a month, which stops if he cannot work"], did: ["Term life S$800,000 to age 65, with CI rider S$400,000", "Whole life base S$50,000 with 5× multiplier and early CI rider for lifelong cover"], note: "High, affordable cover while the children depend on him, plus a whole life core that continues after age 65.", stats: [["S$1.05m", "death cover"], ["S$650k", "CI cover"]] },
            { img: "grandmother", alt: "A grandmother walking in a park with two grandchildren", t: "Case 3: Retirement and legacy", who: ["Professional, age 55, condo fully paid", "Wants lifelong cover and a legacy for her grandchildren"], did: ["Whole life S$300k, 3× multiplier", "CI rider and premium waiver", "10-year limited pay, lifelong cover", "Named for her grandchildren"], stats: [["S$900,000", "cover to age 85, including retirement years"]] },
          ].map((c) => (
            <Box key={c.t} className="flex flex-col !p-0 overflow-hidden">
              <Image src={`${IMG}/${c.img}.jpg`} alt={c.alt} className="aspect-[3/2] w-full object-cover" />
              <div className="flex flex-1 flex-col gap-4 p-5">
              <H3>{c.t}</H3>
              <div><span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">The profile</span>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">{c.who.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div><span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">What they adopted</span>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">{c.did.map((x) => <li key={x}>{x}</li>)}</ul></div>
              {c.note && <P><strong>Why it works:</strong> {c.note}</P>}
              <div className="mt-auto flex flex-wrap gap-6 border-t border-[var(--border-subtle)] pt-4">
                {c.stats.map(([n, l]) => <div key={n}><div className="text-2xl font-bold text-[var(--accent)]">{n}</div><P>{l}</P></div>)}
              </div>
              </div>
            </Box>
          ))}
        </div>

        <div className="mt-12 space-y-4">
          <Photo name="family-adviser" alt="A family reviewing their plan with an adviser" className="aspect-[7/3]" />
          <H3>What our clients have in common</H3>
          <Grid cols={4}>
            <Item t="1. Whole life core" b="Lifelong cover that never expires." />
            <Item t="2. Multiplier when young" b="Up to 5× cover while children depend on them." />
            <Item t="3. Early CI rider" b="Pays at early stages, when treatment works best." />
            <Item t="4. Limited pay" b="Premiums end before retirement; protection continues." />
          </Grid>
          <P>Across the industry: investment-linked plans took a 46% share (Jan–Sep 2026), annual premium business grew 15.9% in 2025, and 4 in 5 new policies were sold through advisers and tied representatives.</P>
          <Source>LIA Singapore industry results, 4Q2025 and 3Q2026 releases.</Source>
        </div>
      </Section>

      {/* ---------------- 3 CLAIMS ---------------- */}
      <Section id="claims" className="scroll-mt-28">
        <SectionHeader eyebrow="Part 3" title="Claims statistics" description="What Singapore's life insurers paid out, and what it means for you." />
        <div className="mt-10 space-y-12">
          <div className="space-y-4">
            <H3>Singapore's life insurers keep paying</H3>
            <Grid cols={3}>
              <Stat n="S$15.06b" label="paid in total in Jan–Sep 2026, more than S$15 billion" />
              <Stat n="+5.5%" label="rise in death, TPD and CI payouts in 2025 compared with 2024" />
              <Stat n="S$2.23b" label="individual health claims in Jan–Sep 2026, mostly Integrated Shield Plans" />
            </Grid>
            <Box>
              <p className="mb-3 text-sm font-semibold">Payouts to policyholders and beneficiaries, S$ billion</p>
              <Table head={["Period", "Death, TPD & CI", "Policy maturity"]} rows={[["2024", "1.94", "16.18"], ["2025", "2.05", "12.17"], ["Jan–Sep 2026", "1.68", "11.15"]]} />
            </Box>
            <Source>LIA Singapore industry results releases (Feb 2025, Feb 2026, Nov 2026). 2026 figures cover January to September.</Source>
          </div>

          <div className="space-y-4">
            <H3>Where life claim money goes</H3>
            <Box className="space-y-3">
              <p className="text-sm font-semibold">Share of life insurance claims by benefit</p>
              <Bar label="Critical illness" value={49.68} max={50} text="49.7%" />
              <Bar label="Death" value={47.51} max={50} text="47.5%" />
              <Bar label="TPD" value={2.81} max={50} text="2.8%" />
            </Box>
            <Grid cols={3}>
              <Stat n="S$756m" label="CI claims paid in Jan–Sep 2026" />
              <Stat n="S$52,343" label="average CI claim, versus a CI need of S$357,864" />
              <Stat n="S$48,534" label="average death claim payout" />
            </Grid>
            <Source>LIA Singapore 3Q2026 results; SmartWealth life insurance claims study (36 months of claims); LIA Protection Gap Study 2022.</Source>
          </div>

          <div className="space-y-4">
            <H3>What is claimed and when</H3>
            <Box className="space-y-3">
              <p className="text-sm font-semibold">Principal causes of death in Singapore, 2024 (% of deaths)</p>
              <Bar label="Cancer" value={26.5} max={30} text="26.5%" />
              <Bar label="Pneumonia" value={23.0} max={30} text="23.0%" />
              <Bar label="Ischaemic heart disease" value={19.6} max={30} text="19.6%" />
              <Bar label="Stroke" value={5.6} max={30} text="5.6%" />
              <Bar label="Other causes" value={25.3} max={30} text="25.3%" />
            </Box>
            <Grid cols={4}>
              <Stat n="73.2%" label="of CI claims are for cancer" />
              <Stat n="93.5%" label="of CI claims come from just five conditions" />
              <Stat n="51–55" label="peak age of critical illness claims" />
              <Stat n="27 months" label="average CI recovery, costing about S$170,000" />
            </Grid>
            <Source>MOH principal causes of death 2024; SmartWealth life claims study (36 months); Singlife Critical Illness Study 2026.</Source>
          </div>
        </div>
      </Section>

      {/* ---------------- 4 SERVICES: WILL ---------------- */}
      <Section id="will" tone="sunken" className="scroll-mt-28">
        <SectionHeader eyebrow="Part 4: Our services" title="Wills" description="Wills, LPA, AMD, CPF, nominations, retirement and general insurance." />
        <Photo name="will-planning" alt="A couple at home going through their will and papers together" className="mt-8 aspect-[21/9]" />
        <div className="mt-10 space-y-12">
          <div className="space-y-4">
            <H3>Why a will matters</H3>
            <P>What happens in Singapore when someone dies without a will:</P>
            <Grid cols={4}>
              <Item t="50 / 50 split" b="The law decides: half to your spouse, half shared equally among your children." />
              <Item t="Court first" b="Family must apply for letters of administration before assets can be released." />
              <Item t="Assets on hold" b="Bank accounts, your HDB flat and shares stay frozen while probate is pending." />
              <Item t="No guardian" b="You cannot choose who raises children under 21 or how their money is managed." />
            </Grid>
            <P><strong>A will lets you name:</strong> executor · guardian · beneficiaries and shares · specific gifts · charity.</P>
            <Source>Intestate Succession Act (Cap. 146); Singapore Academy of Law Wills Registry; mygateway.sg estate planning guides.</Source>
          </div>

          <div className="space-y-4">
            <H3>Who gets what without a will</H3>
            <P>Under the Intestate Succession Act, before CPF and nominated insurance money:</P>
            <Table
              head={["Family situation", "Distribution by law", "What you cannot control"]}
              rows={[
                ["Spouse and children", "Spouse gets 50%; children share the other 50% equally", "Stepchildren, in-laws and charities get nothing"],
                ["No children, parents alive", "Spouse gets 50%; parents get 50%", "Your spouse may not keep the family home"],
                ["No children or parents", "Spouse receives everything", "Siblings and relatives get nothing"],
              ]}
            />
            <P>Small estates of S$50,000 or less can go to the Public Trustee without a court grant. With a will, you decide who gets what, when, and who is in charge.</P>
            <Source>Intestate Succession Act (Cap. 146), ss 6–8; Public Trustee Act (Cap. 260). CPF and nominated insurance pass outside the will.</Source>
          </div>

          <div className="space-y-4">
            <H3>Our will service with getArrange</H3>
            <P>A lawyer-vetted will platform used by major Singapore insurers.</P>
            <Steps items={[["Guide", "Plan gifts, guardians and executor with your adviser."], ["Draft", "Unlimited wills of any complexity, lawyer-vetted."], ["Sign", "Sign and witness; see what each family member gets."], ["Update", "Review after marriage, a birth or property changes."]]} />
            <Grid cols={3}>
              <Stat n="S$225" label="per person for a complete, lawyer-vetted will" />
              <Stat n="S$400" label="for a couple, with two wills prepared together" />
              <Stat n="Probate help" label="partner law firms handle estate administration" />
            </Grid>
            <Source>getarrange.com; our will writing fees (Dec 2026). A will must be signed with two witnesses.</Source>
          </div>
        </div>
      </Section>

      {/* ---------------- LPA & AMD ---------------- */}
      <Section id="lpa" className="scroll-mt-28">
        <SectionHeader eyebrow="Part 4: Our services" title="LPA and AMD" description="Choose who decides for you, and what treatment you want, before you ever need to." />
        <div className="mt-10 space-y-12">
          <div className="space-y-4">
            <H3>Lasting Power of Attorney (LPA): what and why</H3>
            <P>You choose who decides for you, before you lose the ability.</P>
            <div className="grid gap-4 lg:grid-cols-2">
              <Box>
                <h4 className="font-semibold">What is an LPA?</h4>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                  <li>A legal deed under the Mental Capacity Act</li>
                  <li>For anyone aged 21 or older (the donor)</li>
                  <li>Appoints trusted people (donees) to act if you lose mental capacity</li>
                  <li>Two areas: personal welfare, and property and affairs</li>
                  <li>Takes effect only when you can no longer make decisions</li>
                </ul>
              </Box>
              <Box>
                <h4 className="font-semibold">Why make one now?</h4>
                <P className="mt-2"><strong>Without an LPA:</strong> your family must apply to court for a Deputyship order: months of paperwork and legal fees.</P>
                <P className="mt-2"><strong>With an LPA:</strong> your donee can act straight away on bank accounts, CPF claims, the HDB flat, bills and medical decisions.</P>
              </Box>
            </div>
            <Source>MSF Office of the Public Guardian (msf.gov.sg/opg), accessed Dec 2026; Mental Capacity Act 2008.</Source>
          </div>

          <div className="space-y-4">
            <H3>LPA: how to make one</H3>
            <Steps items={[["Choose donees", "Trusted people, 21+ and not bankrupt, for welfare and for property."], ["Pick a form", "Form 1: general powers, 98% of citizens. Form 2: custom, by a lawyer."], ["Certify", "A certificate issuer confirms you understand it. Professional fee."], ["Apply online", "Submit through the OPG portal (OPGO). Donees act once registered."]]} />
            <Box>
              <h4 className="font-semibold">Costs and tips</h4>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                <li>S$0 to make a Form 1 LPA for Singapore Citizens</li>
                <li>A fee is paid to the LPA certificate issuer</li>
                <li>Pair it with an Advance Care Plan (ACP) and name your donee as spokesperson</li>
              </ul>
            </Box>
            <Source>MSF Office of the Public Guardian, "Making an LPA" (msf.gov.sg/opg), accessed Dec 2026. Book a certificate issuer via OPGO.</Source>
          </div>

          <div className="space-y-4">
            <H3>Advance Medical Directive (AMD): what and why</H3>
            <P>Your own voice on extraordinary treatment at the end of life: a signed statement refusing extraordinary life-sustaining treatment if you are terminally ill and unconscious.</P>
            <Grid>
              <Item t="It only applies when needed" b="Only if a doctor certifies you are terminally ill. Pain relief and basic care continue." />
              <Item t="Always voluntary" b="Forcing anyone to make or revoke one is a criminal offence. Anyone aged 21+ who is not mentally disordered can make one, whatever their health today." />
              <Item t="Spares your family" b="Loved ones are spared making an impossible choice for you." />
            </Grid>
            <Source>Ministry of Health, Advance Medical Directive (moh.gov.sg), updated 7 Oct 2025; Ask gov.sg, "How does an AMD work?"</Source>
          </div>

          <div className="space-y-4">
            <H3>AMD: how to make one</H3>
            <P>Three steps. No lawyer needed, and it is free to register.</P>
            <Grid>
              <Item t="1. Get the AMD form" b="From a clinic, polyclinic or hospital, or download it from MOH." />
              <Item t="2. Sign before a doctor and a witness" b="Second witness: not family and not a beneficiary, both present at the same sitting." />
              <Item t="3. Mail it to the Registrar of AMD" b="Sealed envelope to the Registrar, Ministry of Health. Valid once registered." />
            </Grid>
            <Box>
              <h4 className="font-semibold">Good to know</h4>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                <li>An acknowledgement is sent once registered</li>
                <li>Revoke anytime, before at least one witness</li>
                <li>An ACP records your care wishes in detail</li>
                <li>Copies are not valid; only the original</li>
              </ul>
            </Box>
            <Source>Ministry of Health, Advance Medical Directive page (moh.gov.sg), updated 7 Oct 2025.</Source>
          </div>
        </div>
      </Section>

      {/* ---------------- CPF & RETIREMENT ---------------- */}
      <Section id="cpf" tone="sunken" className="scroll-mt-28">
        <SectionHeader eyebrow="Part 4: Our services" title="CPF, nominations and retirement" description="What happens to your CPF and insurance money, and how to plan the years after work." />
        <Photo name="planning-desk" alt="A desk with a planning notebook, calculator and folders" className="mt-8 aspect-[4/1]" />
        <div className="mt-10 space-y-12">
          <div className="space-y-4">
            <H3>CPF nomination: don't leave it to chance</H3>
            <P>Your will does not cover CPF savings. A nomination decides who receives them.</P>
            <div className="grid gap-4 lg:grid-cols-2">
              <Box>
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">With nomination</span>
                <div className="mt-1 text-2xl font-bold">~10 working days</div>
                <P className="mt-2">CPF Board pays your nominees directly. No Public Trustee, no waiting for family to be traced.</P>
              </Box>
              <Box>
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">Without nomination</span>
                <div className="mt-1 text-2xl font-bold">Up to 6 months</div>
                <P className="mt-2">CPF Board pays the Public Trustee, which traces your family and distributes the money. An admin fee applies.</P>
              </Box>
            </div>
            <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
              <li>Covers Ordinary, Special, MediSave and Retirement Account balances</li>
              <li>Free to make or change online via the CPF website</li>
              <li>Muslim members may nominate under CPF rules or by Faraid</li>
            </ul>
            <Source>CPF Board, "Making a CPF nomination" and "What happens to my CPF savings when I die?" (cpf.gov.sg), accessed Dec 2026.</Source>
          </div>

          <div className="space-y-4">
            <H3>Insurance nomination: with and without</H3>
            <P>A nomination lets your death benefit go straight to the people you choose.</P>
            <Table
              head={["Aspect", "With nomination", "Without nomination"]}
              rows={[
                ["Who receives", "The nominees you name", "Insurer may pay up to S$150,000 to a spouse, parent, child, sibling or executor; the rest goes to the estate"],
                ["Probate", "Not needed for the death benefit", "Estate share needs probate or letters of administration"],
                ["Time and cost", "Faster payout, no legal fees", "Months of paperwork and legal fees, plus court fees"],
              ]}
            />
            <Grid cols={2}>
              <Item t="Revocable nomination" b="Anyone as nominee; change anytime; death benefit only; a later will can override it." />
              <Item t="Trust nomination" b="Spouse or children only; all benefits; locked in; generally protected from creditors." />
            </Grid>
            <Source>LIA Singapore, "Guide on Insurance Nomination" (Mar 2026). DPS and IPs cannot use trust nominations.</Source>
          </div>

          <div className="space-y-4">
            <H3>Turning 55: your Retirement Account</H3>
            <P>A new Retirement Account (RA) is created with at least your Full Retirement Sum.</P>
            <Grid cols={3}>
              <Stat n="S$110,200" label="Basic Retirement Sum (BRS): if you pledge your HDB flat" />
              <Stat n="S$220,400" label="Full Retirement Sum (FRS): the default sum set aside at 55" />
              <Stat n="S$440,800" label="Enhanced Retirement Sum (ERS): the maximum you can top up" />
            </Grid>
            <P>Sums for those turning 55 in 2026. In 2027: BRS S$114,100, FRS S$228,200, ERS S$456,400.</P>
            <Grid cols={4}>
              <Item t="1. Savings move" b="Special Account first, then Ordinary, into the RA." />
              <Item t="2. Withdraw" b="Any amount above the FRS, from 55 onwards." />
              <Item t="3. Top up" b="Raise your RA up to the ERS, anytime." />
              <Item t="4. Payouts" b="CPF LIFE from 65, or defer to as late as 70." />
            </Grid>
            <Source>CPF Board retirement sums page and "Turning 55" article (cpf.gov.sg), accessed Dec 2026.</Source>
          </div>

          <div className="space-y-4">
            <H3>CPF LIFE: which plan is good?</H3>
            <P>Three plans pay you a monthly income for life. The trade-off is now versus later.</P>
            <Table
              head={["Plan", "Monthly payout", "Over time", "Left for family", "Best if you…"]}
              rows={[
                ["Escalating", "Starts lower", "Grows up to 2% a year, for life", "Lower", "Worry about rising costs in old age"],
                ["Standard", "Higher at the start", "Stays level for life", "Moderate", "Want more income from the start"],
                ["Basic", "Lowest", "Falls when combined CPF balances drop below S$60,000", "Highest", "Value leaving more to your family"],
              ]}
            />
            <P>All three pay for life, and any remaining premium balance goes to your beneficiaries. S$1,000 today is about S$1,500 in 20 years (CPF's estimate); that is what Escalating guards against.</P>
            <Source>CPF Board, "Choosing your CPF LIFE plan" (cpf.gov.sg, 2026). Deferring payouts to 70 can add up to 7% a year.</Source>
          </div>

          <div className="space-y-4">
            <H3>How much will you get each month?</H3>
            <Box className="space-y-3">
              <p className="text-sm font-semibold">CPF LIFE Standard, monthly payout from 65, by Retirement Account balance at 55 (male)</p>
              <Bar label="S$110,200 (BRS)" value={950} max={3440} text="S$950" />
              <Bar label="S$150,000" value={1250} max={3440} text="S$1,250" />
              <Bar label="S$220,400 (FRS)" value={1780} max={3440} text="S$1,780" />
              <Bar label="S$300,000" value={2380} max={3440} text="S$2,380" />
              <Bar label="S$440,800 (ERS)" value={3440} max={3440} text="S$3,440" />
            </Box>
            <Grid cols={3}>
              <Stat n="Up to S$4,580" label="a month at ERS if you start at 70" />
              <Stat n="Up to 7%" label="higher payout for each year you defer" />
              <Stat n="S$3,560" label="a month for a couple, each at FRS" />
            </Grid>
            <Source>CPF Board, "How much CPF payouts can I get every month?" (cpf.gov.sg, 16 Jun 2026).</Source>
          </div>

          <div className="space-y-4">
            <H3>How much does a couple need?</H3>
            <P>A couple's monthly basic need was S$2,351 in 2019, rising to about S$3,493 twenty years on. Retirement from age 65 to 95 or 100 means 30 to 35 years. CPF LIFE covers the basics; you add for health and leisure.</P>
            <Table
              head={["Total for a couple's basic living costs, S$ million", "Today's dollars", "Future dollars (2% a year)"]}
              rows={[["Retire at 65, live to 95", "0.85", "1.26"], ["Retire at 65, live to 100", "0.99", "1.47"]]}
            />
            <P>Illustrative: NUS/LKYSPP 2019 basic need S$2,351 a month for a couple, +2% a year for 20 years, 12 months a year.</P>
          </div>

          <div className="space-y-4">
            <H3>Plans every couple should have through life</H3>
            <P>Five layers of retirement readiness, built in this order.</P>
            <Photo name="family-walk" alt="A father and mother walking their young son through a green neighbourhood" className="aspect-[7/3]" />
            <Grid>
              <Item t="1. CPF LIFE" b="Lifetime income; a couple at FRS gets S$3,560 a month from 65." />
              <Item t="2. Retirement income" b="Annuity, savings or retirement ILP to top up income as prices rise." />
              <Item t="3. Health" b="Integrated Shield Plan above MediShield Life, premiums from MediSave." />
              <Item t="4. Long-term care" b="CareShield Life from 30 plus a supplement; care costs near S$3,000 a month." />
              <Item t="5. Protection and legacy" b="Whole life with CI, will, LPA, AMD and nominations." />
            </Grid>
            <Source>CPF Board (CPF LIFE payouts, Jun 2026); MOH CareShield Life; Singlife care cost estimate.</Source>
          </div>

          <div className="space-y-4">
            <H3>Company plans help, but don't rely on them</H3>
            <P>Group benefits follow your job, not your life. Know where they stop.</P>
            <div className="grid gap-4 lg:grid-cols-2">
              <Box>
                <h4 className="font-semibold">What they give you</h4>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                  <li>Company-paid medical: outpatient and hospital</li><li>Often term life of one to three times salary</li><li>DPS and sometimes personal accident</li><li>Low or no cost while employed</li>
                </ul>
              </Box>
              <Box>
                <h4 className="font-semibold">Where they stop</h4>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                  <li>Cover ends when you leave or retire</li><li>No critical illness lump sum</li><li>No long-term care payout</li><li>New employers may exclude existing illnesses</li>
                </ul>
              </Box>
            </div>
            <Box><P><strong>Scenario:</strong> retrenched at 58, group medical ends, diagnosed with cancer at 59: no CI payout, hospital bills uninsured, and a new job's cover may exclude cancer. Scenario is illustrative; salary multiples and benefits vary by employer and insurer.</P></Box>
          </div>
        </div>
      </Section>

      {/* ---------------- GENERAL INSURANCE ---------------- */}
      <Section id="general" className="scroll-mt-28">
        <SectionHeader eyebrow="Part 4: Our services" title="General insurance" description="Home, car, travel and helper cover, and a fire extinguisher worth keeping close." />
        <div className="mt-10 space-y-12">
          <div className="space-y-4">
            <H3>Home and liability</H3>
            <P>Your home is your biggest asset, and fire is a real, rising risk: 1,051 residential fires in 2025, up 8.6%, with 94 injuries and 6 deaths (SCDF). On Christmas Day 2026, a Teban Gardens bedroom fire, believed to be of electrical origin, sent 3 to hospital and evacuated about 120 residents.</P>
            <Grid cols={4}>
              <Item t="HDB Fire Insurance" b="Compulsory with an HDB loan; covers the structure, not your things." />
              <Item t="Home Contents" b="Furniture, electronics and renovations: fire, theft, water damage." />
              <Item t="Personal Liability" b="Pays if someone is hurt in your home or you damage their property." />
              <Item t="Mortgage Protection" b="Clears the home loan if the owner dies, or also on critical illness." />
            </Grid>
            <Source>SCDF Fire Statistics 2025; AsiaOne (25 Dec 2026); HDB; CPF Board.</Source>
          </div>

          <div className="space-y-4">
            <H3>Car, travel and helper</H3>
            <P>Everyday risks, and vehicle fires are more common than we think: 226 vehicle fires in 2025, mainly from overheating and electrical faults in the engine compartment (SCDF). A petrol car was gutted on the KJE on 6 Dec 2026; on 19 Nov 2026, an EV battery fire at a Sin Ming workshop sent 2 to hospital.</P>
            <Grid>
              <Item t="Car" b="Third-party bodily-injury cover is compulsory by law. Comprehensive adds own damage and theft." />
              <Item t="Travel" b="Medical first: emergency care abroad, trip delays and lost luggage. Buy per trip or yearly." />
              <Item t="Domestic helper" b="MOM minimum medical cover of S$60,000 a year, plus S$60,000 personal accident." />
            </Grid>
            <Source>SCDF Fire Statistics 2025; AsiaOne (7 Dec 2026); The Straits Times (19 Nov 2026).</Source>
          </div>

          <div className="space-y-4">
            <H3>Fire extinguisher for home, office and car</H3>
            <P>Professional firefighting in a can: a compact 600 ml can that is easy to keep at home, in the office or in the car.</P>
            <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
              <Box>
                <h4 className="font-semibold">Why keep one at hand?</h4>
                <ul className="mt-2 grid gap-x-6 gap-y-1 text-sm text-[var(--text-secondary)] sm:grid-cols-2">
                  {["Extinguishes small fires instantly", "100% plant-based, non-toxic liquid", "Rapid cool-down; no re-ignition", "10-year shelf life, zero maintenance", "Compact 600 ml can, easy to keep", "Works from -16°C to 65°C, sprays 2 to 7 m"].map((x) => (
                    <li key={x} className="flex gap-2"><Icon name="check" size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />{x}</li>
                  ))}
                </ul>
                <P className="mt-4"><strong>Keep it in your:</strong> home and kitchen · office · car · boat and camper · campsite.</P>
                <P className="mt-2"><strong>Certifications:</strong> BS 6165:2019 · EN 1568-3:2008 (Annex H) · Toxin-free (REACH) · PFOA/PFOS-free · Tested by Florida State Fire College, US.</P>
              </Box>
              <Box className="justify-center text-center">
                <Image src={`${IMG}/extinguisher.jpg`} alt="Fire Terminator 600 ml red fire extinguisher can" className="mx-auto mb-4 aspect-[4/5] w-full max-w-[14rem] rounded-xl object-cover" />
                <div className="text-4xl font-bold text-[var(--accent)]">S$30</div>
                <P className="mt-1">each, available from us</P>
                <P className="mt-3">Features and certifications as stated on the product label (Fire Terminator FT JN1010).</P>
              </Box>
            </div>
          </div>
        </div>
      </Section>

      {/* ---------------- CONTACT ---------------- */}
      <Section id="contact" tone="sunken" className="scroll-mt-28">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-5">
            <SectionHeader eyebrow="How we help" title="Protection, legacy and retirement, with one director" description="Book a complimentary review for you and your family." />
            <Grid cols={2}>
              <Item t="Protection review" b="Life, CI, health and your company benefits." />
              <Item t="Wills" b="Simplified writing via getArrange from S$225." />
              <Item t="LPA and AMD" b="Guidance to prepare, certify and register." />
              <Item t="CPF planning" b="Nominations, RA top-ups and CPF LIFE choices." />
              <Item t="Retirement and general insurance" b="Couple income plans, home, car, travel and helper." />
            </Grid>
            <Box>
              <h4 className="font-semibold">Next steps</h4>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                <li><strong>Review</strong> your existing policies and CPF protection.</li>
                <li><strong>Analyse</strong> your needs: income, debts and dependants.</li>
                <li><strong>Illustrate</strong> a personalised plan with insurer illustrations.</li>
              </ol>
            </Box>
          </div>
          <Box className="h-fit space-y-4">
            <Image src={`${IMG}/handshake.jpg`} alt="An adviser shaking hands with a couple at the start of a review" className="aspect-[16/9] w-full rounded-xl object-cover" />
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">Talk to us</span>
            <div>
              <div className="text-2xl font-semibold">Venkat Kumar</div>
              <P>Director, AIA, Wealthify Vision Financial</P>
              <P className="mt-2">16+ years' experience in Financial Services. Specialises in retirement planning for working professionals and business owners. MBA · Certified Financial Planner (CFP) · IBF Qualified in Private Banking &amp; Wealth Management · Certified Estate Planner · CPF Board volunteer · Mentor at SINDA.</P>
            </div>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2"><Icon name="mail" size={16} className="text-[var(--accent)]" /><a className="hover:underline" href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
              <li className="flex items-center gap-2"><Icon name="phone" size={16} className="text-[var(--accent)]" /><a className="hover:underline" href="tel:+6592377656">{PHONE}</a></li>
              <li className="flex items-center gap-2"><Icon name="map-pin" size={16} className="text-[var(--accent)]" />AIA Tampines #08-33</li>
            </ul>
            <Btn href={`mailto:${EMAIL}?subject=Life%20protection%20review`}>Book a complimentary review</Btn>
          </Box>
        </div>
        <p className="mt-10 text-xs text-[var(--text-secondary)]">
          General information, current to Dec 2026. Not a recommendation to buy any product. Product and platform details may change; confirm current terms before acting. Case studies are illustrative profiles, not real clients. Actual premiums and values depend on age, health, product and insurer.
        </p>
      </Section>
      </EditablePage>
    </MarketingShell>
  );
}
