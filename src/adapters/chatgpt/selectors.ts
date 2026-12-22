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
const USER_TARGET_SELECTORS = [
  '[data-testid="user-message"]',
  ".whitespace-pre-wrap",
  '[data-message-author-role="user"] p',
];
const ASSISTANT_TARGET_SELECTORS = [
  ".markdown.prose",
  ".markdown",
  ".prose",
  '[data-markdown-text-style="assistant-message"]',
];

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

/** Resolve the element whose visible box should receive the decoration shell. */
export function findMessageTarget(roleEl: HTMLElement, role: MessageRole): HTMLElement {
  const selectors = role === "outgoing" ? USER_TARGET_SELECTORS : ASSISTANT_TARGET_SELECTORS;
  return firstVisible(roleEl, selectors) ?? roleEl;
}

export function findMessageRoot(roleEl: HTMLElement): HTMLElement {
  return (
    roleEl.closest<HTMLElement>(TURN_ROOT_SELECTOR) ??
    roleEl.parentElement ??
    roleEl
  );
}

export function discoverChatGptMessages(root: ParentNode = document): DetectedMessage[] {
  const roleEls = dedupeNested(collectRoleElements(root));
  const messages: DetectedMessage[] = [];

  roleEls.forEach((roleEl, index) => {
    const role = roleFromElement(roleEl);
    if (!role) return;
    if (!isVisible(roleEl)) return;

    const target = findMessageTarget(roleEl, role);
    messages.push({
      key: identityKey(roleEl, role, index),
      role,
      target,
      root: findMessageRoot(roleEl),
    });
  });

  return messages;
}
