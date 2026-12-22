import type { BubbleSide } from "@/src/bubbles/types";

/** Role mapped to the extension's visual side convention. */
export type MessageRole = "incoming" | "outgoing";

/** A message discovered on a website, with its identity and visible content box. */
export interface DetectedMessage {
  /** Stable key used to avoid duplicate decorations and track removal. */
  key: string;
  role: MessageRole;
  /** The element that draws the visible message box (measured for shell sizing). */
  target: HTMLElement;
  /** Outer message/turn element used for identity and observation. */
  root: HTMLElement;
}

/** Generic website adapter contract — no site-specific logic in the shared engine. */
export interface SiteAdapter {
  readonly id: string;
  readonly name: string;
  /** URL match patterns used by the content script / adapter registry. */
  readonly matches: string[];
  /** Whether this adapter handles the given URL. */
  matchesUrl(url: string): boolean;
  /** Discover all currently rendered messages, optionally scoped to a subtree. */
  discoverMessages(root?: ParentNode): DetectedMessage[];
  /** Start observing the site for message changes; returns a cleanup function. */
  observe(onChange: () => void): () => void;
  /** Optional role override for sites whose semantics differ from side. */
  roleOf?(element: HTMLElement): MessageRole | null;
}

export type { BubbleSide };
