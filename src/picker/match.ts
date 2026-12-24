import { TEXT_INPUT, type FoundMessage } from "@/src/adapters/generic/detect";
import { isExtensionNode, isVisible } from "@/src/adapters/shared/dom";
import type { SiteRule } from "./rules";

/** Elements for a selector, or none when the page cannot parse it. */
export function queryAll(root: ParentNode, selector: string): HTMLElement[] {
  try {
    return [...root.querySelectorAll<HTMLElement>(selector)].filter(
      (element) => element instanceof HTMLElement && !isExtensionNode(element),
    );
  } catch {
    return [];
  }
}

function readable(element: HTMLElement): boolean {
  return (
    // A message being edited belongs to the site until the edit is done.
    !element.matches(TEXT_INPUT) &&
    !element.querySelector(TEXT_INPUT) &&
    Boolean(element.textContent?.trim()) &&
    isVisible(element)
  );
}

function firstMatches(root: ParentNode, selectors: string[]): HTMLElement[] {
  for (const selector of selectors) {
    const elements = queryAll(root, selector).filter(readable);
    if (elements.length > 0) return elements;
  }
  return [];
}

/** Messages the user's selection finds. An element is only ever used once. */
export function matchRule(root: ParentNode, rule: SiteRule): FoundMessage[] {
  const found: FoundMessage[] = [];
  const add = (role: FoundMessage["role"]) => {
    for (const element of firstMatches(root, rule[role])) {
      const taken = found.some(
        (other) => other.element.contains(element) || element.contains(other.element),
      );
      if (!taken) found.push({ element, role, bubble: element });
    }
  };
  add("outgoing");
  add("incoming");
  return found;
}
