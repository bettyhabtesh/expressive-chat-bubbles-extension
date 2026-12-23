import type { DetectedMessage, MessageRole } from "../types";
import {
  collectMatchingElements,
  dedupeNested,
  findDecoratedHost,
  findPaintedAncestor,
  firstVisible,
  isExtensionNode,
  isVisible,
  sortInDocumentOrder,
} from "../shared/dom";

/**
 * Tiered Gemini DOM selectors.
 *
 * Gemini's chat transcript is Angular-rendered. Each turn is a
 * `.conversation-container` (with a stable-ish id) containing a
 * `<user-query>` and one or more `<model-response>` elements. Older/alternate
 * markup falls back to `.query-content` / `.response-container`. Extension
 * nodes are always ignored.
 */

const USER_QUERY_SELECTOR = "user-query";
const FALLBACK_USER_SELECTOR = ".query-content";
const MODEL_RESPONSE_SELECTOR = "model-response";
const FALLBACK_ASSISTANT_SELECTOR = ".response-container";

const USER_BUBBLE_SELECTOR =
  ".user-query-bubble-with-background, [class*='user-query-bubble']";

const ASSISTANT_HOST_SELECTORS = [
  ".markdown.markdown-main-panel",
  ".markdown",
  "message-content",
  ".model-response-text",
];

function collectByRole(
  root: ParentNode,
  primarySelector: string,
  fallbackSelector: string,
): HTMLElement[] {
  const primary = dedupeNested(
    collectMatchingElements(root, primarySelector),
  );
  if (primary.length > 0) return primary;
  return dedupeNested(collectMatchingElements(root, fallbackSelector));
}

function roleFromElement(el: HTMLElement): MessageRole | null {
  if (el.matches(`${USER_QUERY_SELECTOR}, ${FALLBACK_USER_SELECTOR}`)) {
    return "outgoing";
  }
  if (
    el.matches(
      `${MODEL_RESPONSE_SELECTOR}, ${FALLBACK_ASSISTANT_SELECTOR}`,
    )
  ) {
    return "incoming";
  }
  return null;
}

function isInsideTurn(el: HTMLElement, turn: HTMLElement): boolean {
  return el === turn || turn.contains(el);
}

export function findGeminiTurnRoot(roleEl: HTMLElement): HTMLElement {
  return (
    roleEl.closest<HTMLElement>(".conversation-container") ??
    roleEl.closest<HTMLElement>('[data-test-id="chat-history-container"]') ??
    roleEl.parentElement ??
    roleEl
  );
}

function identityKey(
  roleEl: HTMLElement,
  role: MessageRole,
  turn: HTMLElement,
  index: number,
): string {
  const turnId = turn.id || "";
  if (turnId) return `${role}:turn=${turnId}`;
  if (roleEl.id) return `${role}:id=${roleEl.id}`;
  return `${role}:index=${index}`;
}

function findUserContent(roleEl: HTMLElement): HTMLElement {
  return (
    firstVisible(roleEl, [
      ".query-text",
      ".query-text-line",
      ".query-content",
      ".user-query-content",
    ]) ?? roleEl
  );
}

function findUserBubbleHost(
  roleEl: HTMLElement,
  content: HTMLElement,
  turn: HTMLElement,
): HTMLElement {
  const decorated = findDecoratedHost(roleEl, content, turn);
  if (decorated) return decorated;

  const explicitCandidates = [
    content.closest<HTMLElement>(USER_BUBBLE_SELECTOR),
    roleEl.querySelector<HTMLElement>(USER_BUBBLE_SELECTOR),
    roleEl.closest<HTMLElement>(USER_BUBBLE_SELECTOR),
  ];
  for (const candidate of explicitCandidates) {
    if (
      candidate &&
      !isExtensionNode(candidate) &&
      isInsideTurn(candidate, turn) &&
      isVisible(candidate)
    ) {
      return candidate;
    }
  }

  const painted = findPaintedAncestor(content, turn);
  if (painted && !isExtensionNode(painted) && isInsideTurn(painted, turn)) {
    return painted;
  }

  return content;
}

function hasMeaningfulContent(el: HTMLElement): boolean {
  if ((el.textContent ?? "").trim().length > 0) return true;
  return (
    el.querySelector(
      "p, pre, ul, ol, table, code, img, response-element",
    ) != null
  );
}

function findAssistantHost(
  roleEl: HTMLElement,
  turn: HTMLElement,
): { bubble: HTMLElement; content: HTMLElement } | null {
  const decorated = findDecoratedHost(roleEl, roleEl, turn);
  if (decorated) {
    const content =
      firstVisible(decorated, [
        ".markdown.markdown-main-panel",
        ".markdown",
        "message-content",
      ]) ?? decorated;
    return { bubble: decorated, content };
  }

  const markdown = firstVisible(roleEl, [
    ".markdown.markdown-main-panel",
    ".markdown",
  ]);
  if (markdown) return { bubble: markdown, content: markdown };

  for (const selector of ["message-content", ".model-response-text"]) {
    const candidate = firstVisible(roleEl, [selector]);
    if (candidate && hasMeaningfulContent(candidate)) {
      return { bubble: candidate, content: candidate };
    }
  }

  return null;
}

export function discoverGeminiMessages(
  root: ParentNode = document,
): DetectedMessage[] {
  const userEls = collectByRole(
    root,
    USER_QUERY_SELECTOR,
    FALLBACK_USER_SELECTOR,
  );
  const assistantEls = collectByRole(
    root,
    MODEL_RESPONSE_SELECTOR,
    FALLBACK_ASSISTANT_SELECTOR,
  );

  const candidates: Array<{ el: HTMLElement; role: MessageRole }> = [
    ...userEls.map((el) => ({ el, role: "outgoing" as const })),
    ...assistantEls.map((el) => ({ el, role: "incoming" as const })),
  ];

  const sorted = sortInDocumentOrder(candidates.map((c) => c.el));
  const roleByEl = new Map(candidates.map((c) => [c.el, c.role]));

  const messages: DetectedMessage[] = [];
  const keyCounts = new Map<string, number>();

  sorted.forEach((roleEl, index) => {
    const role = roleByEl.get(roleEl) ?? roleFromElement(roleEl);
    if (!role) return;

    const turn = findGeminiTurnRoot(roleEl);
    let bubble: HTMLElement;
    let content: HTMLElement;

    if (role === "outgoing") {
      content = findUserContent(roleEl);
      bubble = findUserBubbleHost(roleEl, content, turn);
    } else {
      const host = findAssistantHost(roleEl, turn);
      if (!host) return;
      ({ bubble, content } = host);
    }

    if (!isVisible(bubble) && !isVisible(content)) return;

    const baseKey = identityKey(roleEl, role, turn, index);
    const seen = keyCounts.get(baseKey) ?? 0;
    keyCounts.set(baseKey, seen + 1);
    messages.push({
      key: seen === 0 ? baseKey : `${baseKey}#${seen}`,
      role,
      bubble,
      content,
      turn,
      root: roleEl,
    });
  });

  return messages;
}
