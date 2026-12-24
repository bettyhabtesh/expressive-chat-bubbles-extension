import { browser } from "#imports";
import { hasSiteAccess } from "@/src/access";

const PICKER_FILE = "/content-scripts/picker.js";
const PENDING_KEY = "ecb.pendingPick";
/** An unanswered request must not open the picker much later. */
const PENDING_MS = 2 * 60 * 1000;

interface PendingPick {
  tabId: number;
  hostname: string;
  at: number;
}

export async function openPicker(tabId: number): Promise<void> {
  await browser.scripting.executeScript({ target: { tabId }, files: [PICKER_FILE] });
}

/** Remember which tab asked, for when the browser's dialog closes the popup. */
export function setPendingPick(tabId: number, hostname: string): Promise<void> {
  const pending: PendingPick = { tabId, hostname, at: Date.now() };
  return browser.storage.session.set({ [PENDING_KEY]: pending });
}

export function clearPendingPick(): Promise<void> {
  return browser.storage.session.remove(PENDING_KEY);
}

/** Called once access was granted. */
export async function openPendingPicker(): Promise<void> {
  const stored = await browser.storage.session.get(PENDING_KEY);
  const pending = stored[PENDING_KEY] as PendingPick | undefined;
  if (!pending) return;
  await clearPendingPick();
  if (Date.now() - pending.at > PENDING_MS || !(await hasSiteAccess(pending.hostname))) return;
  try {
    const tab = await browser.tabs.get(pending.tabId);
    if (tab.url && new URL(tab.url).hostname === pending.hostname) await openPicker(pending.tabId);
  } catch {
    // The tab was closed in the meantime.
  }
}
