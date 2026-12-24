import "./chatgpt";
import "./claude";
import "./gemini";
import "./telegram";
import type { SiteRule } from "@/src/picker/rules";
import { genericAdapter } from "./generic";
import { createPickedAdapter } from "./picked";
import { findAdapterForUrl } from "./registry";
import type { SiteAdapter } from "./types";

/**
 * A dedicated adapter always wins, then what the user pointed out on this
 * site; the generic one covers everything else.
 */
export function resolveAdapter(url: string, rule: SiteRule | null = null): SiteAdapter {
  return findAdapterForUrl(url) ?? (rule ? createPickedAdapter(rule) : genericAdapter);
}
