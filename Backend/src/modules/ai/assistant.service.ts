import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type ChatTurn = { role: 'user' | 'assistant'; content: string };
export type AssistantReply = { reply: string; links: { label: string; href: string }[]; adviser: boolean };

const SITE_FACTS = `SingAdvisor is a Singapore learning and consultancy practice (since 2016) offering:
- Trainings (programmes for students, corporate teams and professionals) — /trainings, course store at /learn/store
- Events (talks, carnivals, workshops) — /events
- Consultancy engagements — /consultancy
- Careers — /careers
- Blog — /blog, Newsletter — /newsletter
- Membership plans with perks — /membership
- About — /about, Contact / call-back / consultation enquiries — /contact
Office: 2 Kallang Avenue, #08-16, CT Hub, Singapore 339407 (visits by appointment).`;

/** Topic -> where to send the visitor. Doubles as the offline answer when no
 * LLM key is configured, so the widget is useful on a fresh install. */
const TOPICS: { match: RegExp; answer: string; links: { label: string; href: string }[] }[] = [
  { match: /train|course|class|learn|programme|program|workshop/i, answer: 'We run trainings for students, corporate teams and professionals. You can browse every programme and book a place online.', links: [{ label: 'Browse trainings', href: '/learn/store' }] },
  { match: /event|talk|carnival|seminar|webinar/i, answer: 'Our events page lists upcoming and past events, with dates, venues and registration.', links: [{ label: 'See events', href: '/events' }] },
  { match: /consult|advis|advice|book|appointment|venkat|meet/i, answer: 'Our consultancy team can help. See the consultancy services, or send us an enquiry and an adviser will get back to you.', links: [{ label: 'Consultancy', href: '/consultancy' }, { label: 'Send an enquiry', href: '/contact' }] },
  { match: /career|job|hiring|vacanc|work with/i, answer: 'We are hiring. Open roles and how to apply are on the careers page.', links: [{ label: 'View careers', href: '/careers' }] },
  { match: /member|plan|perk|subscri/i, answer: 'Membership gives you members-only articles and other perks. See the plans and pick one.', links: [{ label: 'Membership plans', href: '/membership' }] },
  { match: /blog|article|newsletter|read/i, answer: 'Our blog and newsletter cover saving, planning and getting more out of what you learn.', links: [{ label: 'Read the blog', href: '/blog' }, { label: 'Newsletter', href: '/newsletter' }] },
  { match: /where|address|location|office|find you|visit/i, answer: 'Our office is at 2 Kallang Avenue, #08-16, CT Hub, Singapore 339407. Visits are by appointment.', links: [{ label: 'Contact us', href: '/contact' }] },
  { match: /contact|email|phone|call|whatsapp|reach|human|adviser|advisor|person|speak/i, answer: 'Leave your details and we will call or WhatsApp you back, or message us directly.', links: [{ label: 'Contact us', href: '/contact' }] },
];

const MAX_TURNS = 8;
const MAX_CHARS = 600;

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);

  constructor(private readonly config: ConfigService) {}

  private fallback(message: string): AssistantReply {
    const hit = TOPICS.find((t) => t.match.test(message));
    if (hit) return { reply: hit.answer, links: hit.links, adviser: /human|adviser|advisor|person|speak|call/i.test(message) };
    return {
      reply: "I can point you to trainings, events, consultancy, careers, membership or our contact details. What are you looking for? If you'd rather speak to an adviser, I can connect you.",
      links: [{ label: 'Talk to an adviser', href: '/contact' }],
      adviser: true,
    };
  }

  async chat(history: ChatTurn[]): Promise<AssistantReply> {
    const turns = history.slice(-MAX_TURNS).map((t) => ({ role: t.role, content: t.content.slice(0, MAX_CHARS) }));
    const last = [...turns].reverse().find((t) => t.role === 'user')?.content ?? '';

    const apiKey = this.config.get<string>('QWEN_API_KEY');
    if (!apiKey || apiKey === 'your-qwen-api-key') return this.fallback(last);

    const baseUrl = this.config.get<string>('QWEN_BASE_URL') || 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1';
    const model = this.config.get<string>('QWEN_MODEL') || 'qwen-plus';
    const system = `You are the SingAdvisor website assistant. Answer visitors' common questions briefly (max 3 sentences), explain terms simply, and point them to the relevant page. Use only these facts; if unsure, say so and offer to connect them with an adviser (/contact). Never invent prices, dates or policies.\n\n${SITE_FACTS}`;

    try {
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, messages: [{ role: 'system', content: system }, ...turns], temperature: 0.3, max_tokens: 300 }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`Qwen ${res.status}`);
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error('empty reply');
      // Links come from our own topic table, never from model output.
      const hit = TOPICS.filter((t) => t.match.test(`${last} ${text}`)).slice(0, 2);
      return {
        reply: text,
        links: hit.flatMap((t) => t.links).slice(0, 3),
        adviser: /adviser|advisor|human|speak|call/i.test(`${last}`),
      };
    } catch (err) {
      this.logger.warn(`Assistant LLM failed, using fallback: ${(err as Error).message}`);
      return this.fallback(last);
    }
  }
}
