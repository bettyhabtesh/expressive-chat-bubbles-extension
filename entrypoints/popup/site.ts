import { browser } from "#imports";
import { hasSiteAccess, requestSiteAccess } from "@/src/access";
import { DEDICATED_MATCHES } from "@/src/adapters/matches";
import { clearPendingPick, openPendingPicker, openPicker, setPendingPick } from "@/src/picker/open";
import { getRule } from "@/src/picker/rules";

/** The website in the tab the popup was opened on. */
export interface CurrentSite {
  tabId: number;
  hostname: string;
  hasAccess: boolean;
  /** Whether the user picked messages here, and whether they are on the page. */
  selection: "none" | "working" | "not-found";
}

/** Null where picking is not possible or not needed. */
export async function getCurrentSite(): Promise<CurrentSite | null> {
  void clearPendingPick().catch(() => {});
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab?.id == null || !tab.url) return null;
    const { hostname, protocol } = new URL(tab.url);
    if (protocol !== "https:") return null;
    if (DEDICATED_MATCHES.some((match) => match === `https://${hostname}/*`)) return null;

    const [hasAccess, rule] = await Promise.all([hasSiteAccess(hostname), getRule(hostname)]);
    let selection: CurrentSite["selection"] = "none";
    if (rule) {
      const works = await isOnPage(tab.id, [...rule.outgoing, ...rule.incoming]);
      selection = works ? "working" : "not-found";
    }
    return { tabId: tab.id, hostname, hasAccess, selection };
  } catch {
    return null;
  }
}

async function isOnPage(tabId: number, selectors: string[]): Promise<boolean> {
  const [result] = await browser.scripting.executeScript({
    target: { tabId },
    args: [selectors],
    // Runs in the page, so it cannot use anything from this file.
    func: (list: string[]) =>
      list.some((selector) => {
        try {
          return document.querySelector(selector) != null;
        } catch {
          return false;
        }
      }),
  });
  return result?.result === true;
}

/** Must be called directly from a click, since it may ask for access. */
export async function startPicking(site: CurrentSite): Promise<void> {
  if (site.hasAccess) {
    await openPicker(site.tabId);
    window.close();
    return;
  }
  // Not awaited: the browser only shows its dialog right after the click.
  const pending = setPendingPick(site.tabId, site.hostname);
  const granted = await requestSiteAccess(site.hostname);
  await pending;
  if (!granted) return clearPendingPick();
  // The background does this too, in case the dialog closed this popup. The
  // picker ignores a second call.
  await openPendingPicker();
  window.close();
}
