import type { DetectedMessage, MessageRole } from "../types";
import {
  collectMatchingElements,
  dedupeNested,
  findDecoratedHost,
  findPaintedAncestor,
  firstVisible,
  isExtensionNode,
  isVisible,
} from "../shared/dom";

/**
 * Tiered Claude DOM selectors.
 *
 * Current Claude (2026) renders each turn inside
 * `[data-testid="transcript-row"]` with a `[data-cds="UserMessage"]` /
 * `[data-cds="AssistantMessage"][data-testid="assistant-message"]` pair.
 * Older builds used `[data-user-message-bubble="true"]` and
 * `.font-claude-response` / `.font-claude-message`. Both generations are
 * supported, while extension-injected nodes are always ignored.
 */

const USER_ROLE_SELECTOR = [
  '[data-testid="user-message"]',
  '[data-user-message-bubble="true"]',
  '[data-cds="UserMessage"]',
].join(", ");

const ASSISTANT_ROLE_SELECTOR = [
  '[data-testid="assistant-message"]',
  '[data-cds="AssistantMessage"]',
  ".font-claude-response",
  ".font-claude-message",
  "[data-is-streaming]",
].join(", ");

const ROLE_SELECTOR = `${USER_ROLE_SELECTOR}, ${ASSISTANT_ROLE_SELECTOR}`;
const USER_BUBBLE_SELECTOR = '[data-user-message-bubble="true"], .group\\/bubble';

const ASSISTANT_HOST_SELECTORS = [
  '[data-cds="Prose"]',
  ".font-claude-response .standard-markdown",
  ".font-claude-message .standard-markdown",
  ".standard-markdown",
  ".progressive-markdown",
  ".font-claude-response",
  ".font-claude-message",
];

const ASSISTANT_CONTENT_SELECTORS = [
  ".standard-markdown",
  ".progressive-markdown",
  '[data-perf-reply-text=""]',
  '[data-cds="Prose"]',
];

function roleFromElement(el: HTMLElement): MessageRole | null {
  if (el.matches(USER_ROLE_SELECTOR)) return "outgoing";
  if (el.matches(ASSISTANT_ROLE_SELECTOR)) return "incoming";
  return null;
}

function isInsideTurn(el: HTMLElement, turn: HTMLElement): boolean {
  return el === turn || turn.contains(el);
}

export function findClaudeTurnRoot(roleEl: HTMLElement): HTMLElement {
  const row = roleEl.closest<HTMLElement>('[data-testid="transcript-row"]');
  if (row) return row;

  const renderRoot = roleEl.closest<HTMLElement>("[data-test-render-count]");
  if (renderRoot) return renderRoot;

  const legacyGroup = roleEl.closest<HTMLElement>(
    ".mb-1.mt-6.group, .mb-1.group, .mt-6.group",
  );
  if (legacyGroup) return legacyGroup;

  return (
    roleEl.closest<HTMLElement>("[data-is-streaming]") ??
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
  const turnKey = roleEl
    .closest<HTMLElement>("[data-turn-key]")
    ?.getAttribute("data-turn-key");
  if (turnKey) return `${role}:turn=${turnKey}`;

  const row = roleEl.closest<HTMLElement>('[data-testid="transcript-row"]');
  if (row) {
    const rowKey =
      row.getAttribute("data-rs-index") ?? row.getAttribute("data-index");
    if (rowKey) return `${role}:row=${rowKey}`;
  }

  const id = roleEl.id || turn.id;
  if (id) return `${role}:id=${id}`;

  return `${role}:index=${index}`;
}

function findUserContent(roleEl: HTMLElement): HTMLElement {
  return (
    firstVisible(roleEl, [
      ".whitespace-pre-wrap",
      '[data-testid="user-message"] .whitespace-pre-wrap',
      '[data-testid="user-message"]',
      ".cds-user-message-body",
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
    roleEl.closest<HTMLElement>(USER_BUBBLE_SELECTOR),
    roleEl.querySelector<HTMLElement>(USER_BUBBLE_SELECTOR),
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

  return roleEl;
}

function findAssistantHost(
  roleEl: HTMLElement,
  turn: HTMLElement,
): { bubble: HTMLElement; content: HTMLElement } | null {
  const decorated = findDecoratedHost(roleEl, roleEl, turn);
  if (decorated) {
    return {
      bubble: decorated,
      content: firstVisible(decorated, ASSISTANT_CONTENT_SELECTORS) ?? decorated,
    };
  }

  const bubble = firstVisible(roleEl, ASSISTANT_HOST_SELECTORS);
  if (!bubble) return null;
  const content = firstVisible(bubble, ASSISTANT_CONTENT_SELECTORS) ?? bubble;
  return { bubble, content };
}

export function discoverClaudeMessages(
  root: ParentNode = document,
): DetectedMessage[] {
  const roleEls = dedupeNested(
    collectMatchingElements(root, ROLE_SELECTOR),
  );
  const messages: DetectedMessage[] = [];
  const keyCounts = new Map<string, number>();

  roleEls.forEach((roleEl, index) => {
    const role = roleFromElement(roleEl);
    if (!role) return;

    const turn = findClaudeTurnRoot(roleEl);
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
