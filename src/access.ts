import { browser } from "#imports";
import { ALL_SITES, DEDICATED_MATCHES } from "@/src/adapters/matches";

const UNIVERSAL_ACCESS = { origins: [ALL_SITES] };

export function hasUniversalAccess(): Promise<boolean> {
  return browser.permissions.contains(UNIVERSAL_ACCESS);
}

/** Opens the browser's own dialog. Must be called directly from a click. */
export function requestUniversalAccess(): Promise<boolean> {
  return browser.permissions.request(UNIVERSAL_ACCESS);
}

/** One website, as a pattern the browser can grant. */
export function sitePattern(hostname: string): string {
  return `https://${hostname}/*`;
}

export function hasSiteAccess(hostname: string): Promise<boolean> {
  return browser.permissions.contains({ origins: [sitePattern(hostname)] });
}

/** Opens the browser's own dialog. Must be called directly from a click. */
export function requestSiteAccess(hostname: string): Promise<boolean> {
  return browser.permissions.request({ origins: [sitePattern(hostname)] });
}

/** Everything the user allowed: all sites, or a list of single ones. */
export async function grantedPatterns(): Promise<string[]> {
  const { origins = [] } = await browser.permissions.getAll();
  if (origins.includes(ALL_SITES)) return [ALL_SITES];
  return origins
    .filter((origin) => origin.startsWith("https://") && !DEDICATED_MATCHES.includes(origin))
    .sort();
}

export function onUniversalAccessChange(listener: () => void): () => void {
  browser.permissions.onAdded.addListener(listener);
  browser.permissions.onRemoved.addListener(listener);
  return () => {
    browser.permissions.onAdded.removeListener(listener);
    browser.permissions.onRemoved.removeListener(listener);
  };
}
