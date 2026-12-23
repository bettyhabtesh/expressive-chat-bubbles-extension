import { browser } from "#imports";
import { hasBubbleStyle } from "@/src/bubbles/themes/registry";
import { SUPPORTED_SITES } from "@/src/sites";

/** Settings shared by the popup and all website adapters. */
export interface ExtensionSettings {
  /** Master switch. When false, no website decorations are applied. */
  enabled: boolean;
  /** Per-site switches, keyed by adapter ID. */
  sites: Record<string, boolean>;
  /** Built-in theme ID used for the current user's messages. */
  outgoingTheme: string;
  /** Built-in theme ID used for other speakers' (assistant) messages. */
  incomingTheme: string;
}

export const SETTINGS_STORAGE_KEY = "ecb.settings";

const DEFAULT_SITES: Record<string, boolean> = Object.fromEntries(
  SUPPORTED_SITES.map((site) => [site.id, true]),
);

export const DEFAULT_SETTINGS: Readonly<ExtensionSettings> = {
  enabled: true,
  sites: DEFAULT_SITES,
  outgoingTheme: "chombe",
  incomingTheme: "bubu",
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validThemeId(value: unknown, fallback: string): string {
  return typeof value === "string" && hasBubbleStyle(value) ? value : fallback;
}

/** Normalize arbitrary stored data into safe, validated settings. */
export function normalizeSettings(raw: unknown): ExtensionSettings {
  const obj = isPlainObject(raw) ? raw : {};
  const rawSites = isPlainObject(obj.sites) ? obj.sites : {};
  const sites: Record<string, boolean> = {};
  for (const [siteId, fallback] of Object.entries(DEFAULT_SETTINGS.sites)) {
    sites[siteId] = typeof rawSites[siteId] === "boolean" ? (rawSites[siteId] as boolean) : fallback;
  }

  return {
    enabled: typeof obj.enabled === "boolean" ? obj.enabled : DEFAULT_SETTINGS.enabled,
    sites,
    outgoingTheme: validThemeId(obj.outgoingTheme, DEFAULT_SETTINGS.outgoingTheme),
    incomingTheme: validThemeId(obj.incomingTheme, DEFAULT_SETTINGS.incomingTheme),
  };
}

export async function getSettings(): Promise<ExtensionSettings> {
  try {
    const stored = await browser.storage.local.get(SETTINGS_STORAGE_KEY);
    return normalizeSettings(stored[SETTINGS_STORAGE_KEY]);
  } catch {
    return normalizeSettings(undefined);
  }
}

export async function saveSettings(
  patch: Partial<ExtensionSettings>,
): Promise<ExtensionSettings> {
  const current = await getSettings();
  const next = normalizeSettings({
    ...current,
    ...patch,
    sites: {
      ...current.sites,
      ...(isPlainObject(patch.sites) ? patch.sites : {}),
    },
  });
  await browser.storage.local.set({ [SETTINGS_STORAGE_KEY]: next });
  return next;
}

/** Subscribe to settings changes in popup, background, or content scripts. */
export function subscribeSettings(
  listener: (settings: ExtensionSettings) => void,
): () => void {
  const onChange = (
    changes: Record<string, { newValue?: unknown }>,
    areaName: string,
  ) => {
    if (areaName !== "local" || !(SETTINGS_STORAGE_KEY in changes)) return;
    listener(normalizeSettings(changes[SETTINGS_STORAGE_KEY]?.newValue));
  };
  browser.storage.onChanged.addListener(onChange);
  return () => browser.storage.onChanged.removeListener(onChange);
}
