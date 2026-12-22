import type { SiteAdapter } from "./types";

const adapters = new Map<string, SiteAdapter>();

export function registerAdapter(adapter: SiteAdapter): void {
  adapters.set(adapter.id, adapter);
}

export function getAdapter(id: string): SiteAdapter | undefined {
  return adapters.get(id);
}

export function listAdapters(): SiteAdapter[] {
  return Array.from(adapters.values());
}

/** Pick the first registered adapter that handles the current URL. */
export function findAdapterForUrl(url: string): SiteAdapter | undefined {
  return Array.from(adapters.values()).find((adapter) => adapter.matchesUrl(url));
}
