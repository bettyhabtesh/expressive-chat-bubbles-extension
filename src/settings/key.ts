import { browser } from "#imports";

export const SETTINGS_STORAGE_KEY = "ecb.settings";

/**
 * Read only the master switch. Kept apart from `storage.ts`, which pulls in
 * every theme and its artwork, so the page detector stays small.
 */
export async function isExtensionEnabled(): Promise<boolean> {
  try {
    const stored = await browser.storage.local.get(SETTINGS_STORAGE_KEY);
    const raw = stored[SETTINGS_STORAGE_KEY] as { enabled?: unknown } | undefined;
    return raw?.enabled !== false;
  } catch {
    return false;
  }
}
