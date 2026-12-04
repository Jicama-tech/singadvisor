/** Admin-editable homepage extras (GET /homepage/config) and the consultation
 * slots already held. Both fail soft: a fetch error returns the built-in
 * defaults so the homepage never depends on this endpoint being up. */

export type HomeConfig = {
  slides: { src: string; caption: string }[];
  tips: string[];
  /** Mon..Sun, each a list of bookable start hours. */
  weeklyHours: number[][];
  daysOff: string[];
  windowDays: number;
  /** Whether the floating chat assistant is shown. Off until switched on in Settings -> Homepage. */
  chatEnabled: boolean;
};

export const DEFAULT_HOME_CONFIG: HomeConfig = {
  slides: [],
  tips: [],
  weeklyHours: [[10, 11, 14, 15, 16], [10, 11, 14, 15, 16], [10, 11, 14, 15, 16], [10, 11, 14, 15, 16], [10, 11, 14, 15, 16], [], []],
  daysOff: [],
  windowDays: 45,
  chatEnabled: false,
};

export async function fetchHomeConfig(): Promise<HomeConfig> {
  try {
    const res = await fetch(`${__API_URL__}/homepage/config`);
    if (!res.ok) return DEFAULT_HOME_CONFIG;
    return { ...DEFAULT_HOME_CONFIG, ...((await res.json()) as Partial<HomeConfig>) };
  } catch {
    return DEFAULT_HOME_CONFIG;
  }
}

/** Slots held between two YYYY-MM-DD dates, as "YYYY-MM-DD|hour" keys. */
export async function fetchTakenSlots(from: string, to: string): Promise<Set<string>> {
  try {
    const res = await fetch(`${__API_URL__}/consultations/taken?from=${from}&to=${to}`);
    if (!res.ok) return new Set();
    const rows = (await res.json()) as { date: string; hour: number }[];
    return new Set(rows.map((r) => `${r.date}|${r.hour}`));
  } catch {
    return new Set();
  }
}
