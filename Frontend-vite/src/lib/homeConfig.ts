/** Admin-editable homepage extras (GET /homepage/config) and the consultation
 * slots already held. Both fail soft: a fetch error returns the built-in
 * defaults so the homepage never depends on this endpoint being up. */

import type { OfferingEdit } from "@/lib/offerings";

export type HomeConfig = {
  /** Edits to the "Everything in one place" rows (see lib/offerings.ts). */
  offerings: OfferingEdit[];
  slides: { src: string; caption: string }[];
  tips: string[];
  /** Whether the floating chat assistant is shown. Off until switched on in Settings -> Homepage. */
  chatEnabled: boolean;
};

export const DEFAULT_HOME_CONFIG: HomeConfig = {
  offerings: [],
  slides: [],
  tips: [],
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
