import { hasRealBackground, isExtensionNode } from "../shared/dom";
import { findProse, TEXT_BLOCK, writtenLength } from "./prose";

const DECORATED = '[data-ecb-site-bubble="true"]';
function isBlock(element: Element): boolean {
  const { display } = getComputedStyle(element);
  return !display.startsWith("inline") || display === "inline-block" || display === "inline-flex";
}

/**
 * The element inside a message that should become the bubble: the one the site
 * paints as a bubble, or else the tightest block around the written text.
 */
export function findGenericBubble(message: HTMLElement): HTMLElement | null {
  const decorated = message.matches(DECORATED)
    ? message
    : message.querySelector<HTMLElement>(DECORATED);
  if (decorated) return decorated;

  const total = writtenLength(message);
  if (total === 0) return null;

  let current = message;
  for (;;) {
    const style = getComputedStyle(current);
    if (hasRealBackground(style) && parseFloat(style.borderTopLeftRadius) > 1) return current;
    const next = [...current.children].find(
      (child): child is HTMLElement =>
        child instanceof HTMLElement &&
        !isExtensionNode(child) &&
        !child.matches(TEXT_BLOCK) &&
        isBlock(child) &&
        writtenLength(child) >= total * 0.9,
    );
    if (!next) break;
    current = next;
  }
  // Controls inside would end up on the character. Text that keeps clear of
  // them, or has them only on its code blocks, can still be used.
  if (current.querySelector("button, [role=button]")) return findProse(current);
  return isBlock(current) ? current : null;
}
