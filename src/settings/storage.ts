import { browser } from "#imports";
import { hasBubbleStyle } from "@/src/bubbles/themes/registry";
import { SETTINGS_STORAGE_KEY } from "./key";

/** Settings shared by the popup and all website adapters. */
export interface ExtensionSettings {
  /** Master switch. When false, no website decorations are applied. */
  enabled: boolean;
  /** Decorate messages the user sent, on every website. */
  outgoingEnabled: boolean;
  /** Decorate messages from other people or an AI, on every website. */
  incomingEnabled: boolean;
  /** Built-in theme ID used for the current user's messages. */
  outgoingTheme: string;
  /** Built-in theme ID used for everyone else's messages. */
  incomingTheme: string;
}

export const DEFAULT_SETTINGS: Readonly<ExtensionSettings> = {
  enabled: true,
  outgoingEnabled: true,
  incomingEnabled: true,
  outgoingTheme: "chombe",
  incomingTheme: "bubu",
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validThemeId(value: unknown, fallback: string): string {
  return typeof value === "string" && hasBubbleStyle(value) ? value : fallback;
}

function validFlag(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

/**
 * Normalize arbitrary stored data into safe, validated settings. Settings
 * saved by older versions simply lose their per-website switches.
 */
export function normalizeSettings(raw: unknown): ExtensionSettings {
  const obj = isPlainObject(raw) ? raw : {};
  return {
    enabled: validFlag(obj.enabled, DEFAULT_SETTINGS.enabled),
    outgoingEnabled: validFlag(obj.outgoingEnabled, DEFAULT_SETTINGS.outgoingEnabled),
    incomingEnabled: validFlag(obj.incomingEnabled, DEFAULT_SETTINGS.incomingEnabled),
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
  const next = normalizeSettings({ ...current, ...patch });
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
