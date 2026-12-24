import { browser } from "#imports";

/**
 * Where the messages are on one website, as pointed out by the user. Holds CSS
 * selectors only, best first, and never anything a message says.
 */
export interface SiteRule {
  version: 1;
  outgoing: string[];
  incoming: string[];
}

export const RULES_STORAGE_KEY = "ecb.siteRules";
export const MAX_SELECTORS = 3;

// Kept apart from `settings/storage.ts`, which pulls in every theme.

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validSelectors(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string" && item.length > 0 && item.length < 500)
    .slice(0, MAX_SELECTORS);
}

export function normalizeRule(raw: unknown): SiteRule | null {
  if (!isPlainObject(raw) || raw.version !== 1) return null;
  const outgoing = validSelectors(raw.outgoing);
  const incoming = validSelectors(raw.incoming);
  return outgoing.length + incoming.length > 0 ? { version: 1, outgoing, incoming } : null;
}

async function readAll(): Promise<Record<string, unknown>> {
  const stored = await browser.storage.local.get(RULES_STORAGE_KEY);
  const rules = stored[RULES_STORAGE_KEY];
  return isPlainObject(rules) ? rules : {};
}

export async function getRule(hostname: string): Promise<SiteRule | null> {
  try {
    const rules = await readAll();
    return Object.hasOwn(rules, hostname) ? normalizeRule(rules[hostname]) : null;
  } catch {
    return null;
  }
}

export async function saveRule(hostname: string, rule: SiteRule): Promise<void> {
  await browser.storage.local.set({
    [RULES_STORAGE_KEY]: { ...(await readAll()), [hostname]: rule },
  });
}

export async function removeRule(hostname: string): Promise<void> {
  const { [hostname]: _removed, ...rest } = await readAll();
  await browser.storage.local.set({ [RULES_STORAGE_KEY]: rest });
}

/** Calls back when any website's rule changes. */
export function subscribeRules(listener: () => void): () => void {
  const onChange = (changes: Record<string, unknown>, areaName: string) => {
    if (areaName === "local" && RULES_STORAGE_KEY in changes) listener();
  };
  browser.storage.onChanged.addListener(onChange);
  return () => browser.storage.onChanged.removeListener(onChange);
}
