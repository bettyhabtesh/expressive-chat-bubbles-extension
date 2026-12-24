import type { BubbleSide } from "@/src/bubbles/types";

/** Role mapped to the extension's visual side convention. */
export type MessageRole = "incoming" | "outgoing";

/** A message discovered on a website, with its identity and visible content box. */
export interface DetectedMessage {
  /** Stable key used to avoid duplicate decorations and track removal. */
  key: string;
  role: MessageRole;
  /**
   * The element that draws (or should draw) the visible message bubble.
   * This becomes the theme surface's content host: its padding is set to the
   * theme's resolved surface padding and the shell is rendered inside it.
   */
  bubble: HTMLElement;
  /** Innermost text/markdown element, used to locate the native bubble. */
  content: HTMLElement;
  /** Outer turn container, used for theme-aware message spacing. */
  turn: HTMLElement;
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
  /**
   * Scroll container holding a message. When given, the controller keeps the
   * reader's place while decorations change message heights.
   */
  scrollContainerOf?(element: HTMLElement): HTMLElement | null;
  /** Optional role override for sites whose semantics differ from side. */
  roleOf?(element: HTMLElement): MessageRole | null;
}

export type { BubbleSide };
