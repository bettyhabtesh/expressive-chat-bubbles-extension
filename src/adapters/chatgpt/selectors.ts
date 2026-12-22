import type { DetectedMessage, MessageRole } from "../types";

/**
 * Tiered ChatGPT DOM selectors.
 *
 * OpenAI has changed turn wrappers several times, so discovery prefers stable
 * semantic/data attributes and falls back to structural containers. Every
 * selector is scoped to the conversation area where possible, and extension
 * nodes are always ignored.
 */

const ROLE_ATTRIBUTE_SELECTOR =
  '[data-message-author-role="user"], [data-message-author-role="assistant"]';
const UNIT_KEY_SELECTOR = "[data-chatgpt-search-unit-key]";
const USER_TESTID_SELECTOR = '[data-testid="user-message"]';
const ASSISTANT_MARKDOWN_SELECTOR = '[data-markdown-text-style="assistant-message"]';
const TURN_ROOT_SELECTOR = [
  '[data-testid^="conversation-turn-"]',
  "[data-turn-id-container]",
  'article[data-turn="user"], article[data-turn="assistant"]',
  'section[data-turn="user"], section[data-turn="assistant"]',
].join(", ");

/** Content candidates ordered from most specific to broadest. */
const USER_CONTENT_SELECTORS = [
  ".whitespace-pre-wrap",
  '[data-testid="user-message"] .whitespace-pre-wrap',
  '[data-testid="user-message"]',
];
const ASSISTANT_CONTENT_SELECTORS = [
  ".markdown.prose",
  ".markdown",
  ".prose",
  '[data-markdown-text-style="assistant-message"]',
];

const DECORATED_HOST_SELECTOR = '[data-ecb-site-bubble="true"]';
const IGNORED_SELECTOR = ".ecb-site-decor, [data-ecb-site-decor]";

function isExtensionNode(el: Element): boolean {
  return el.closest(IGNORED_SELECTOR) != null;
}

function isVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  const cs = getComputedStyle(el);
  if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function firstVisible(root: HTMLElement, selectors: string[]): HTMLElement | null {
  for (const selector of selectors) {
    if (root.matches(selector) && isVisible(root)) return root;
    const found = root.querySelector<HTMLElement>(selector);
    if (found && isVisible(found)) return found;
  }
  return null;
}

function hasVisibleBackgroundOrRadius(cs: CSSStyleDeclaration): boolean {
  const bg = cs.backgroundColor;
  const rgba = /rgba?\(([^)]+)\)/.exec(bg);
  let hasBg = bg !== "transparent" && bg !== "" && bg !== "rgba(0, 0, 0, 0)";
  if (rgba) {
    const parts = rgba[1]!.split(",").map((v) => Number(v.trim()));
    const alpha = parts.length === 4 ? parts[3]! : 1;
    hasBg = alpha > 0.02;
  }
  const radius =
    parseFloat(cs.borderTopLeftRadius) > 1 ||
    parseFloat(cs.borderTopRightRadius) > 1 ||
    parseFloat(cs.borderBottomLeftRadius) > 1 ||
    parseFloat(cs.borderBottomRightRadius) > 1;
  return hasBg || radius;
}

function roleFromUnitKey(key: string | null): MessageRole | null {
  if (!key) return null;
  if (/(?:^|:)user$/i.test(key)) return "outgoing";
  if (/(?:^|:)assistant$/i.test(key)) return "incoming";
  return null;
}

function roleFromElement(el: HTMLElement): MessageRole | null {
  const attr = el.getAttribute("data-message-author-role");
  if (attr === "user") return "outgoing";
  if (attr === "assistant") return "incoming";
  const fromUnit = roleFromUnitKey(el.getAttribute("data-chatgpt-search-unit-key"));
  if (fromUnit) return fromUnit;
  if (el.matches(USER_TESTID_SELECTOR)) return "outgoing";
  if (el.matches(ASSISTANT_MARKDOWN_SELECTOR)) return "incoming";
  return null;
}

/** Collect role-bearing elements from all supported ChatGPT DOM generations. */
function collectRoleElements(root: ParentNode): HTMLElement[] {
  const scope = root instanceof Document ? root.body ?? root.documentElement : root;
  if (!scope) return [];
  const nodes: HTMLElement[] = [];
  for (const el of scope.querySelectorAll<HTMLElement>(
    `${ROLE_ATTRIBUTE_SELECTOR}, ${UNIT_KEY_SELECTOR}, ${USER_TESTID_SELECTOR}, ${ASSISTANT_MARKDOWN_SELECTOR}`,
  )) {
    if (isExtensionNode(el)) continue;
    if (!roleFromElement(el)) continue;
    nodes.push(el);
  }
  return nodes;
}

/** Remove outer role nodes when a more specific inner role node exists. */
function dedupeNested(nodes: HTMLElement[]): HTMLElement[] {
  return nodes.filter(
    (node) => !nodes.some((other) => other !== node && node.contains(other)),
  );
}

function identityKey(el: HTMLElement, role: MessageRole, index: number): string {
  const attrKeys = [
    "data-message-id",
    "data-turn-id",
    "data-testid",
    "data-chatgpt-search-unit-key",
  ];
  for (const attr of attrKeys) {
    const value = el.getAttribute(attr);
    // This test ID is shared by every user message, so it identifies none.
    if (attr === "data-testid" && value === "user-message") continue;
    if (value) return `${role}:${attr}=${value}`;
  }
  const turn = el.closest<HTMLElement>(TURN_ROOT_SELECTOR);
  for (const attr of ["data-turn-id", "data-testid"]) {
    const value = turn?.getAttribute(attr);
    if (value) return `${role}:turn=${value}`;
  }
  // Positional fallback for DOM generations without stable IDs.
  return `${role}:index=${index}`;
}

/**
 * Resolve the element that should become the character bubble.
 *
 * Outgoing messages in ChatGPT render their own colored rounded bubble around
 * the text, so we walk up from the text to find that bubble and replace its
 * visual surface. Incoming assistant messages normally have no native bubble,
 * so the markdown/prose container itself becomes the bubble host.
 */
function hasRealBackground(cs: CSSStyleDeclaration): boolean {
  const bg = cs.backgroundColor;
  if (!bg || bg === "transparent" || bg === "rgba(0, 0, 0, 0)") return false;
  const rgba = /rgba?\(([^)]+)\)/.exec(bg);
  if (rgba) {
    const parts = rgba[1]!.split(",").map((v) => Number(v.trim()));
    const alpha = parts.length === 4 ? parts[3]! : 1;
    return alpha > 0.02;
  }
  return true;
}

function area(el: HTMLElement): number {
  const r = el.getBoundingClientRect();
  return Math.max(0, r.width) * Math.max(0, r.height);
}

export function findBubbleHost(
  roleEl: HTMLElement,
  role: MessageRole,
): { bubble: HTMLElement; content: HTMLElement } {
  const selectors =
    role === "outgoing" ? USER_CONTENT_SELECTORS : ASSISTANT_CONTENT_SELECTORS;
  const content = firstVisible(roleEl, selectors) ?? roleEl;

  // Keep an already decorated host. Decorating makes its background
  // transparent, so the painted-background search below would pick a different
  // element on the next sync and endlessly destroy/recreate the bubble.
  const decorated = content.closest<HTMLElement>(DECORATED_HOST_SELECTOR);
  if (decorated && roleEl.contains(decorated)) return { bubble: decorated, content };

  if (role === "outgoing") {
    // 1) Prefer the innermost ancestor of the text that actually paints the
    // native blue bubble. This neutralizes the real bubble element (not a
    // larger wrapper) so we don't get "blue bubble inside expressive bubble".
    let current: HTMLElement | null = content;
    let radiusFallback: HTMLElement | null = null;
    while (current) {
      const cs = getComputedStyle(current);
      if (hasRealBackground(cs)) {
        return { bubble: current, content };
      }
      if (!radiusFallback && hasVisibleBackgroundOrRadius(cs)) {
        radiusFallback = current;
      }
      if (current === roleEl) break;
      current = current.parentElement;
    }

    // 2) If background is on a sibling/non-ancestor wrapper inside the role
    // (rare DOM shape), pick the smallest painted element that contains the
    // content, or the smallest painted element overall within the role.
    const painted = Array.from(roleEl.querySelectorAll<HTMLElement>("*")).filter((el) => {
      if (isExtensionNode(el)) return false;
      return hasRealBackground(getComputedStyle(el));
    });
    const containing = painted.filter((el) => el.contains(content)).sort((a, b) => area(a) - area(b));
    if (containing[0]) return { bubble: containing[0], content };
    if (painted.length > 0) {
      painted.sort((a, b) => area(a) - area(b));
      return { bubble: painted[0]!, content };
    }

    // 3) Radius-only fallback (no painted background found).
    if (radiusFallback) return { bubble: radiusFallback, content };

    // 4) Last resort: role element's first element child, never the raw text node.
    const roleChild = roleEl.firstElementChild;
    if (roleChild instanceof HTMLElement) return { bubble: roleChild, content };
  }

  return { bubble: content, content };
}

export function findTurnRoot(roleEl: HTMLElement): HTMLElement {
  return (
    roleEl.closest<HTMLElement>(TURN_ROOT_SELECTOR) ??
    roleEl.parentElement ??
    roleEl
  );
}

export function discoverChatGptMessages(root: ParentNode = document): DetectedMessage[] {
  const roleEls = dedupeNested(collectRoleElements(root));
  const messages: DetectedMessage[] = [];
  const keyCounts = new Map<string, number>();

  roleEls.forEach((roleEl, index) => {
    const role = roleFromElement(roleEl);
    if (!role) return;
    if (!isVisible(roleEl)) return;

    const { bubble, content } = findBubbleHost(roleEl, role);
    // One turn can hold several messages; keep their keys distinct so they
    // don't replace each other's decoration on every sync.
    const baseKey = identityKey(roleEl, role, index);
    const seen = keyCounts.get(baseKey) ?? 0;
    keyCounts.set(baseKey, seen + 1);
    messages.push({
      key: seen === 0 ? baseKey : `${baseKey}#${seen}`,
      role,
      bubble,
      content,
      turn: findTurnRoot(roleEl),
      root: roleEl,
    });
  });

  return messages;
}
