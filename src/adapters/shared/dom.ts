/**
 * Shared DOM helpers for website adapters.
 *
 * These utilities intentionally contain no platform-specific selectors or
 * rendering logic; each adapter supplies its own selectors and wiring.
 */

const DECORATED_HOST_SELECTOR = '[data-ecb-site-bubble="true"]';
const IGNORED_SELECTOR = ".ecb-site-decor, [data-ecb-site-decor]";

export function isExtensionNode(el: Element): boolean {
  return el.closest(IGNORED_SELECTOR) != null;
}

export function isVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  const cs = getComputedStyle(el);
  if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function firstVisible(
  root: HTMLElement,
  selectors: readonly string[],
): HTMLElement | null {
  for (const selector of selectors) {
    if (root.matches(selector) && isVisible(root)) return root;
    const found = root.querySelector<HTMLElement>(selector);
    if (found && isVisible(found)) return found;
  }
  return null;
}

export function hasRealBackground(cs: CSSStyleDeclaration): boolean {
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

export function hasVisibleBackgroundOrRadius(cs: CSSStyleDeclaration): boolean {
  if (hasRealBackground(cs)) return true;
  const radius =
    parseFloat(cs.borderTopLeftRadius) > 1 ||
    parseFloat(cs.borderTopRightRadius) > 1 ||
    parseFloat(cs.borderBottomLeftRadius) > 1 ||
    parseFloat(cs.borderBottomRightRadius) > 1;
  return radius;
}

export function collectMatchingElements(
  root: ParentNode,
  selector: string,
): HTMLElement[] {
  const scope =
    root instanceof Document ? root.body ?? root.documentElement : root;
  if (!scope) return [];

  const nodes: HTMLElement[] = [];
  if (
    !(root instanceof Document) &&
    root instanceof HTMLElement &&
    root.matches(selector)
  ) {
    nodes.push(root);
  }
  for (const el of scope.querySelectorAll<HTMLElement>(selector)) {
    if (!isExtensionNode(el)) nodes.push(el);
  }
  return nodes;
}

/** Remove outer candidates when a more specific nested candidate exists. */
export function dedupeNested(nodes: HTMLElement[]): HTMLElement[] {
  return nodes.filter(
    (node) => !nodes.some((other) => other !== node && node.contains(other)),
  );
}

export function sortInDocumentOrder(nodes: HTMLElement[]): HTMLElement[] {
  return [...nodes].sort((a, b) => {
    if (a === b) return 0;
    const position = a.compareDocumentPosition(b);
    if (position & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (position & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  });
}

export function findDecoratedHost(
  roleEl: HTMLElement,
  content: HTMLElement,
  turn: HTMLElement,
): HTMLElement | null {
  const candidates = [
    content.closest<HTMLElement>(DECORATED_HOST_SELECTOR),
    roleEl.closest<HTMLElement>(DECORATED_HOST_SELECTOR),
    roleEl.querySelector<HTMLElement>(DECORATED_HOST_SELECTOR),
  ];
  for (const candidate of candidates) {
    if (candidate && (candidate === turn || turn.contains(candidate))) {
      return candidate;
    }
  }
  return null;
}

/**
 * Walk from `start` toward an ancestor boundary looking for the nearest
 * painted bubble surface. The boundary itself is excluded so a page/turn
 * background is never mistaken for the message bubble.
 */
export function findPaintedAncestor(
  start: HTMLElement,
  stopBefore: HTMLElement | null = null,
): HTMLElement | null {
  let current: HTMLElement | null = start;
  let radiusFallback: HTMLElement | null = null;

  while (current) {
    if (stopBefore && current === stopBefore) break;
    if (isExtensionNode(current)) break;

    const cs = getComputedStyle(current);
    if (hasRealBackground(cs)) return current;
    if (!radiusFallback && hasVisibleBackgroundOrRadius(cs)) {
      radiusFallback = current;
    }

    const parent: HTMLElement | null = current.parentElement;
    if (!parent) break;
    if (stopBefore && !stopBefore.contains(parent)) break;
    current = parent;
  }

  return radiusFallback;
}
