import type { MessageRole } from "../types";
import { hasRealBackground, isExtensionNode, isVisible } from "../shared/dom";
import { findProse } from "./prose";
import { ROLE_CANDIDATES, roleFromMarkup } from "./roles";

/**
 * Decides whether a page is a conversation, and who sent each message.
 *
 * Every answer starts from "no". A page needs a visible message box, and then
 * one of these kinds of evidence:
 *
 * 1. Markup that names the sender of each message, for both sides.
 * 2. A region labelled as messages, whose bubbles line up on two opposite
 *    edges in a single column, the way messengers draw them.
 * 3. A message box docked at the bottom with a conversation in its column:
 *    either bubbles on the right answered by formatted text on the left, the
 *    way AI chats draw them, or bubbles lined up on both edges as in 2. This
 *    needs no names at all, so it also covers sites with scrambled class names.
 *
 * Anything short of that returns nothing, and the page is left untouched.
 */
export interface FoundMessage {
  element: HTMLElement;
  role: MessageRole;
  /** Set when detection already knows which element should become the bubble. */
  bubble?: HTMLElement;
}

const DECORATED = '[data-ecb-site-bubble="true"]';

/** Places that hold lists, controls or page furniture rather than messages. */
export const NOT_A_MESSAGE = [
  "nav",
  "header",
  "footer",
  "aside",
  "form",
  "table",
  "menu",
  "a",
  "button",
  "[role=navigation]",
  "[role=banner]",
  "[role=contentinfo]",
  "[role=complementary]",
  "[role=search]",
  "[role=menu]",
  "[role=menubar]",
  "[role=listbox]",
  "[role=option]",
  "[role=tablist]",
  "[role=toolbar]",
  "[role=tree]",
  "[role=button]",
  "[role=link]",
  "[role=alert]",
  "[role=status]",
  "[role=tooltip]",
].join();

export const TEXT_INPUT =
  'textarea, [role="textbox"], [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]';

const MESSAGE_REGION = '[role="log"], [aria-label], [aria-roledescription]';
const REGION_NAME = /\b(messages?|conversation|chat history|chat log|transcript)\b/i;
const NOT_REGION_NAME = /\b(search|list of|inbox|requests?|notifications?|settings|channels|new message)\b/i;

const MAX_ELEMENTS = 4000;

function findMessageBoxes(root: Document): HTMLElement[] {
  const boxes: HTMLElement[] = [];
  for (const input of root.querySelectorAll<HTMLElement>(TEXT_INPUT)) {
    if (input.closest("nav, header, [role=search], [role=banner]")) continue;
    const label = `${input.getAttribute("aria-label") ?? ""} ${input.getAttribute("placeholder") ?? ""}`;
    if (/\bsearch\b/i.test(label)) continue;
    if (isVisible(input) && input.getBoundingClientRect().width >= 160) boxes.push(input);
  }
  return boxes;
}

function isReadable(element: HTMLElement): boolean {
  return (
    !isExtensionNode(element) &&
    !element.closest(NOT_A_MESSAGE) &&
    // A message being edited belongs to the site until the edit is done.
    !element.matches(TEXT_INPUT) &&
    !element.querySelector(TEXT_INPUT) &&
    Boolean(element.textContent?.trim()) &&
    isVisible(element)
  );
}

function hasBothSides(messages: FoundMessage[]): boolean {
  return (
    messages.some(({ role }) => role === "outgoing") &&
    messages.some(({ role }) => role === "incoming")
  );
}

function findByMarkup(root: Document): FoundMessage[] {
  const named: FoundMessage[] = [];
  for (const element of root.querySelectorAll<HTMLElement>(ROLE_CANDIDATES)) {
    const role = roleFromMarkup(element);
    if (role && isReadable(element)) named.push({ element, role });
  }

  const roles = new Map(named.map(({ element, role }) => [element, role]));
  const mixed = new Set<HTMLElement>();
  const inner = new Set<HTMLElement>();
  for (const { element, role } of named) {
    for (let node = element.parentElement; node; node = node.parentElement) {
      const outerRole = roles.get(node);
      if (!outerRole) continue;
      // Something holding both senders is a list, not a message.
      if (outerRole === role) inner.add(element);
      else mixed.add(node);
    }
  }
  return named.filter(({ element }) => {
    if (mixed.has(element)) return false;
    if (!inner.has(element)) return true;
    // Its outer element was a list, so this one is the message after all.
    for (let node = element.parentElement; node; node = node.parentElement) {
      if (roles.has(node) && !mixed.has(node)) return false;
    }
    return true;
  });
}

function isBubble(element: HTMLElement, maxWidth: number): boolean {
  const rect = element.getBoundingClientRect();
  if (rect.width < 24 || rect.height < 20 || rect.width > maxWidth) return false;
  // Decorating makes the site's own background transparent.
  if (element.matches(DECORATED)) return true;
  const style = getComputedStyle(element);
  return (
    parseFloat(style.borderTopLeftRadius) + parseFloat(style.borderTopRightRadius) >= 8 &&
    (hasRealBackground(style) || style.backgroundImage.includes("gradient"))
  );
}

/** Outermost painted, rounded text blocks in these elements. */
function findBubbles(roots: Element[], maxWidth: number): HTMLElement[] {
  const bubbles: HTMLElement[] = [];
  const queue = [...roots].reverse();
  for (let seen = 0; queue.length > 0 && seen < MAX_ELEMENTS; seen += 1) {
    const element = queue.pop();
    if (!(element instanceof HTMLElement) || element.matches(NOT_A_MESSAGE)) continue;
    if (!element.textContent?.trim()) continue;
    if (isBubble(element, maxWidth) && isReadable(element)) bubbles.push(element);
    else queue.push(...[...element.children].reverse());
  }
  return bubbles;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

function readRegion(
  region: HTMLElement,
  minimum: number,
  candidates?: HTMLElement[],
): FoundMessage[] {
  const area = region.getBoundingClientRect();
  if (area.width < 240 || area.height < 160) return [];
  // Which edge is "mine" is not predictable in right-to-left layouts.
  if (getComputedStyle(region).direction === "rtl") return [];

  const elements = candidates ?? findBubbles([...region.children], area.width * 0.85);
  const bubbles = elements.map((element) => ({
    element,
    rect: element.getBoundingClientRect(),
  }));
  if (bubbles.length < minimum) return [];

  // Messages form one column. Cards and chips sit side by side.
  const byTop = [...bubbles].sort((a, b) => a.rect.top - b.rect.top);
  if (byTop.some(({ rect }, i) => i > 0 && byTop[i - 1]!.rect.bottom > rect.top + 4)) return [];

  const lean = ({ rect }: { rect: DOMRect }) =>
    (rect.left - area.left - (area.right - rect.right)) / area.width;
  const rights = bubbles.filter((bubble) => lean(bubble) > 0.12);
  const lefts = bubbles.filter((bubble) => lean(bubble) < -0.12);
  if (minimum > 1 && (rights.length === 0 || lefts.length === 0)) return [];

  // Each side must share an edge; that also settles bubbles too wide to lean.
  const rightEdge = median(rights.map(({ rect }) => rect.right));
  const leftEdge = median(lefts.map(({ rect }) => rect.left));
  const found: FoundMessage[] = [];
  for (const { element, rect } of bubbles) {
    const onRight = rights.length > 0 && Math.abs(rect.right - rightEdge) <= 24;
    const onLeft = lefts.length > 0 && Math.abs(rect.left - leftEdge) <= 24;
    if (onRight !== onLeft) found.push({ element, role: onRight ? "outgoing" : "incoming" });
  }
  return found.length >= bubbles.length * 0.75 ? found : [];
}

function findByLayout(root: Document, minimum: number): FoundMessage[] {
  for (const region of root.querySelectorAll<HTMLElement>(MESSAGE_REGION)) {
    const name = `${region.getAttribute("aria-label") ?? ""} ${region.getAttribute("aria-roledescription") ?? ""}`;
    if (NOT_REGION_NAME.test(name)) continue;
    if (region.getAttribute("role") !== "log" && !REGION_NAME.test(name)) continue;
    if (region.closest(NOT_A_MESSAGE)) continue;
    const found = readRegion(region, minimum);
    if (found.length > 0 && (minimum === 1 || hasBothSides(found))) return found;
  }
  return [];
}

/** How far messages may sit from the edges of the message box below them. */
const COLUMN_SLACK = 80;

/** Lists already recognized, for when their right-hand bubbles are unloaded. */
const knownLists = new Set<HTMLElement>();

/** The painted frame around a message box, which spans the message column. */
function composerOf(input: HTMLElement): HTMLElement {
  const width = input.getBoundingClientRect().width;
  let frame = input;
  for (let node = input.parentElement; node && node !== document.body; node = node.parentElement) {
    const rect = node.getBoundingClientRect();
    if (rect.width > width + 240 || rect.height > 400) break;
    frame = node;
  }
  return frame;
}

/** Chats keep the message box at the bottom; comment and contact forms do not. */
function isDocked(composer: HTMLElement): boolean {
  const { bottom } = composer.getBoundingClientRect();
  return bottom > window.innerHeight * 0.6 && bottom <= window.innerHeight + 8;
}

/** Code blocks and callouts in running text are painted too, but not messages. */
function isInsideProse(element: HTMLElement, region: HTMLElement): boolean {
  for (let node = element.parentElement; node && node !== region; node = node.parentElement) {
    if ([...node.children].some((child) => child.matches("p"))) return true;
  }
  return false;
}

function readReplies(
  region: HTMLElement,
  composer: HTMLElement,
  bubbles: HTMLElement[],
): FoundMessage[] {
  const column = composer.getBoundingClientRect();
  const sent = bubbles.filter((element) => {
    if (element.matches(DECORATED)) return element.dataset.ecbSiteSide === "outgoing";
    const rect = element.getBoundingClientRect();
    return (
      Math.abs(rect.right - column.right) <= COLUMN_SLACK &&
      rect.left - column.left - Math.abs(column.right - rect.right) >= 24
    );
  });

  const replyIn = (branch: Element): HTMLElement | null => {
    if (!(branch instanceof HTMLElement) || branch.matches(NOT_A_MESSAGE)) return null;
    if (branch.contains(composer) || sent.some((bubble) => branch.contains(bubble))) return null;
    const prose = findProse(branch);
    if (!prose || !isReadable(prose)) return null;
    const { left } = prose.getBoundingClientRect();
    return Math.abs(left - column.left) <= COLUMN_SLACK ? prose : null;
  };

  // The list is the nearest element where a reply follows the sent bubble.
  const lists = new Set<HTMLElement>();
  const answered: HTMLElement[] = [];
  for (const bubble of sent) {
    const { bottom } = bubble.getBoundingClientRect();
    for (let node = bubble; node !== region && node.parentElement; node = node.parentElement) {
      const list = node.parentElement;
      const hasReply = [...list.children].some((sibling) => {
        if (sibling === node) return false;
        const reply = replyIn(sibling);
        return reply != null && reply.getBoundingClientRect().top >= bottom - 4;
      });
      if (!hasReply) continue;
      lists.add(list);
      answered.push(bubble);
      break;
    }
  }
  for (const list of lists) knownLists.add(list);
  for (const list of knownLists) {
    if (!list.isConnected) knownLists.delete(list);
    else if (region.contains(list)) lists.add(list);
  }
  if (lists.size === 0) return [];

  const edge = median(answered.map((bubble) => bubble.getBoundingClientRect().right));
  const found: FoundMessage[] = sent
    .filter(
      (bubble) =>
        bubble.matches(DECORATED) ||
        Math.abs(bubble.getBoundingClientRect().right - edge) <= 24,
    )
    .map((element) => ({ element, role: "outgoing", bubble: element }));
  const replies = new Set<HTMLElement>();
  for (const list of lists) {
    for (const branch of list.children) {
      const reply = replyIn(branch);
      if (reply) replies.add(reply);
    }
  }
  for (const element of replies) found.push({ element, role: "incoming", bubble: element });
  return found;
}

/** Works outwards from the message box to the conversation it belongs to. */
function findByComposer(inputs: HTMLElement[], confirmed: boolean): FoundMessage[] {
  for (const input of inputs) {
    const composer = composerOf(input);
    if (!isDocked(composer) || getComputedStyle(composer).direction === "rtl") continue;
    const maxWidth = composer.getBoundingClientRect().width - 24;
    const bubbles: HTMLElement[] = [];
    let inner = composer;
    for (let region = composer.parentElement; region; region = region.parentElement) {
      const added = [...region.children].filter((child) => child !== inner);
      const current = region;
      bubbles.push(
        ...findBubbles(added, maxWidth).filter((bubble) => !isInsideProse(bubble, current)),
      );
      inner = region;

      const replies = readReplies(region, composer, bubbles);
      if (replies.length > 0 && (confirmed || hasBothSides(replies))) return replies;
      const sides = readRegion(region, confirmed ? 1 : 4, bubbles);
      if (sides.length > 0 && (confirmed || hasBothSides(sides))) return sides;
      if (region === document.body) break;
    }
  }
  return [];
}

/**
 * @param confirmed The site already proved to be a conversation in this visit,
 *   so a chat where only one side has spoken yet is enough.
 */
export function detectConversation(root: Document, confirmed = false): FoundMessage[] {
  const inputs = findMessageBoxes(root);
  if (inputs.length === 0) return [];
  const named = findByMarkup(root);
  if (hasBothSides(named)) return named;
  const labelled = findByLayout(root, confirmed ? 1 : 4);
  if (hasBothSides(labelled)) return labelled;
  const docked = findByComposer(inputs, confirmed);
  if (hasBothSides(docked) || !confirmed) return docked;
  return [named, labelled, docked].find((messages) => messages.length > 0) ?? [];
}
