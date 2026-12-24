import { isExtensionNode, isVisible } from "../shared/dom";

/** Formatted text starts at one of these; what is inside them is never a message. */
export const TEXT_BLOCK = "p, ul, ol, pre, blockquote, table, h1, h2, h3, h4, h5, h6";
/** Buttons, times and avatars that surround what was actually written. */
const NOT_WRITTEN = "button, [role=button], time, svg, style, script, .ecb-site-decor";

export function writtenLength(element: Element): number {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let length = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.parentElement?.closest(NOT_WRITTEN)) length += node.nodeValue!.trim().length;
  }
  return length;
}

/** Controls may only belong to a block, such as the copy button on code. */
function hasLooseControls(prose: HTMLElement): boolean {
  return [...prose.querySelectorAll("button, [role=button]")].some((control) => {
    let child: Element = control;
    while (child.parentElement && child.parentElement !== prose) child = child.parentElement;
    return !child.matches(TEXT_BLOCK) && !child.querySelector(TEXT_BLOCK);
  });
}

/**
 * The element holding the formatted text of a reply. A reply can open with its
 * reasoning or sources, so the last such element is the answer itself.
 */
export function findProse(branch: HTMLElement): HTMLElement | null {
  const holders = new Set<HTMLElement>();
  for (const block of branch.querySelectorAll<HTMLElement>(TEXT_BLOCK)) {
    const holder = block.parentElement;
    if (!holder || !branch.contains(holder)) continue;
    // Only the outermost blocks count. The message list may itself be a list.
    const enclosing = holder.closest(TEXT_BLOCK);
    if (enclosing && branch.contains(enclosing)) continue;
    if (isExtensionNode(block) || writtenLength(block) === 0 || !isVisible(block)) continue;
    holders.add(holder);
  }
  // A code or table wrapper inside the text is part of it.
  const outer = [...holders].filter((holder) => {
    for (let node = holder.parentElement; node && node !== branch.parentElement; node = node.parentElement) {
      if (holders.has(node)) return false;
    }
    return true;
  });
  const prose = outer.at(-1);
  return prose && !hasLooseControls(prose) ? prose : null;
}
