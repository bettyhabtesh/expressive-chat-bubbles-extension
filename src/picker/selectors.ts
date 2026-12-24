import { NOT_A_MESSAGE, TEXT_INPUT } from "@/src/adapters/generic/detect";
import { TEXT_BLOCK, writtenLength } from "@/src/adapters/generic/prose";
import { hasRealBackground } from "@/src/adapters/shared/dom";
import { nearestScroller } from "@/src/adapters/shared/scroll";
import { queryAll } from "./match";
import { MAX_SELECTORS } from "./rules";

/**
 * Turns one clicked message into selectors that find all messages like it.
 *
 * An ID belongs to a single message, so IDs are never used. Candidates come
 * from attributes, class names and the way elements are nested, and each one is
 * tried on the page before it is trusted.
 */
export interface Selection {
  /** Working selectors, best first. */
  selectors: string[];
  /** What the best one finds. */
  matches: HTMLElement[];
}

interface Token {
  css: string;
  /** Lower is more likely to survive a site update. */
  cost: number;
}

/** Words that describe a message's role rather than what somebody wrote. */
const VOCABULARY =
  /^(?:user|human|me|self|own|assistant|ai|bot|model|incoming|outgoing|in|out|sent|received|messages?|msg|bubble|turn|query|prompt|response|reply|answer|text|content|body|chat|markdown|prose|row|item|listitem|article|true|false|[-_])+$/i;
/** Values here can name a person. */
const PERSONAL_ATTRIBUTE = /(?:author|sender|name|from|title|label|text|content|user|mail|phone)/;
/** True for one message at a time, or only for a moment. */
const PASSING =
  /(?:^|[-_:])(?:hover|focus|active|selected|open|closed|visible|hidden|loading|streaming|typing|animat\w*|first|last|latest|new|unread|index|state|key|id|time|timestamp|date)(?:$|[-_])/i;

const LIST_DEPTH = 5;

function escape(name: string): string {
  return CSS.escape(name);
}

function isScrambled(name: string): boolean {
  return (
    /^(?:css|sc|emotion|jss|svelte)-/.test(name) ||
    /^_?[a-z0-9]*\d[a-z0-9]*$/i.test(name) ||
    /(?:_|--)(?=[a-z0-9]*\d)[a-z0-9]{4,}$/i.test(name)
  );
}

/** Never keep a value that could be a word from the message itself. */
function isFromMessage(value: string, text: string): boolean {
  return !VOCABULARY.test(value) && text.includes(value.toLowerCase());
}

function tokensOf(element: HTMLElement, text: string): Token[] {
  const tokens: Token[] = [];
  for (const { name, value } of element.attributes) {
    if (name !== "role" && !name.startsWith("data-")) continue;
    if (name.startsWith("data-ecb-")) continue;
    const described = VOCABULARY.test(value);
    const plain =
      /^[a-z][a-z_-]{1,31}$/i.test(value) &&
      !PASSING.test(value) &&
      !PERSONAL_ATTRIBUTE.test(name) &&
      !isFromMessage(value, text);
    if (!PASSING.test(name) && (described || plain)) {
      tokens.push({ css: `[${escape(name)}="${value}"]`, cost: described ? 0 : 1 });
    }
    // An attribute such as a message ID differs each time, but always exists.
    if (name !== "role" && !/state|index|hover|focus|selected/.test(name)) {
      tokens.push({ css: `[${escape(name)}]`, cost: /\d/.test(name) ? 3 : 2 });
    }
  }
  for (const name of element.classList) {
    if (PASSING.test(name) || isFromMessage(name, text)) continue;
    tokens.push({ css: `.${escape(name)}`, cost: isScrambled(name) ? 3 : 2 });
  }
  return tokens.sort((a, b) => a.cost - b.cost);
}

function candidatesFor(picked: HTMLElement, text: string): Token[] {
  const own = tokensOf(picked, text).slice(0, 14);
  const tag = picked.tagName.toLowerCase();
  const candidates = [...own];
  const strongest = own.slice(0, 7);
  strongest.forEach((a, i) => {
    for (const b of strongest.slice(i + 1)) {
      candidates.push({ css: a.css + b.css, cost: Math.max(a.cost, b.cost) + 1 });
    }
  });

  const position = [...(picked.parentElement?.children ?? [])].indexOf(picked) + 1;
  let path = "";
  let node = picked.parentElement;
  for (let depth = 1; node && node !== document.body && depth <= LIST_DEPTH; depth += 1) {
    for (const outer of tokensOf(node, text).slice(0, 8)) {
      const cost = outer.cost + 1 + depth * 0.5;
      for (const inner of own.slice(0, 5)) {
        candidates.push({ css: `${outer.css} ${inner.css}`, cost: cost + inner.cost * 0.5 });
      }
      candidates.push({ css: `${outer.css}${path} > ${tag}`, cost: cost + 2 });
      candidates.push({ css: `${outer.css}${path} > ${tag}:nth-child(${position})`, cost: cost + 2.5 });
    }
    path = ` > ${node.tagName.toLowerCase()}${path}`;
    node = node.parentElement;
  }
  return candidates;
}

function overlaps(a: HTMLElement, b: HTMLElement): boolean {
  return a.contains(b) || b.contains(a);
}

/** Share of matches that line up with the picked message on either edge. */
function alignment(picked: HTMLElement, matches: HTMLElement[]): number {
  const own = picked.getBoundingClientRect();
  const rects = matches.map((element) => element.getBoundingClientRect()).filter(({ width }) => width > 0);
  const aligned = rects.filter(
    ({ left, right }) => Math.abs(left - own.left) <= 24 || Math.abs(right - own.right) <= 24,
  );
  return rects.length > 0 ? aligned.length / rects.length : 0;
}

/**
 * @param other The message picked for the other person, which must stay out.
 * @param taken Messages already claimed by the other person's selection.
 */
export function buildSelectors(
  picked: HTMLElement,
  other: HTMLElement | null = null,
  taken: HTMLElement[] = [],
): Selection | null {
  const text = (picked.textContent ?? "").toLowerCase();
  const area = nearestScroller(picked) ?? document.body;
  const avoid = other ? [other, ...taken] : taken;

  const isMisplaced = (element: HTMLElement) => {
    if (!area.contains(element) || element === area) return true;
    if (element.matches(TEXT_INPUT) || element.querySelector(TEXT_INPUT)) return true;
    const furniture = element.closest(NOT_A_MESSAGE);
    return furniture != null && !furniture.contains(picked);
  };

  const seen = new Set<string>();
  const working: Array<Token & { matches: HTMLElement[]; aligned: number }> = [];
  for (const candidate of candidatesFor(picked, text)) {
    if (seen.has(candidate.css)) continue;
    seen.add(candidate.css);
    const matches = queryAll(document, candidate.css);
    if (!matches.includes(picked) || matches.some(isMisplaced)) continue;
    // Matches come in page order, so nesting shows up between neighbours.
    if (matches.some((element, i) => i > 0 && matches[i - 1]!.contains(element))) continue;
    if (avoid.some((element) => matches.some((match) => overlaps(match, element)))) continue;
    const written = matches.filter((element) => writtenLength(element) > 0);
    if (written.length < matches.length * 0.7) continue;
    working.push({ ...candidate, matches, aligned: alignment(picked, matches) });
  }
  if (working.length === 0) return null;

  const most = Math.max(
    ...working.filter(({ aligned }) => aligned >= 0.8).map(({ matches }) => matches.length),
    1,
  );
  const score = (item: (typeof working)[number]) =>
    item.cost + (1 - item.aligned) * 8 - Math.min(item.matches.length / most, 1) * 5;
  working.sort((a, b) => score(a) - score(b));

  const best = working[0]!;
  const same = working.filter(({ matches }) => {
    const shared = matches.filter((element) => best.matches.includes(element)).length;
    return shared >= Math.max(matches.length, best.matches.length) * 0.8;
  });
  // Spares are only useful when they do not lean on the same name.
  const chosen: string[] = [];
  for (const { css } of same) {
    if (chosen.length === MAX_SELECTORS) break;
    if (!chosen.some((existing) => css.includes(existing))) chosen.push(css);
  }
  return { selectors: chosen, matches: best.matches };
}

function isPainted(element: HTMLElement): boolean {
  const style = getComputedStyle(element);
  return (
    !style.display.startsWith("inline") &&
    parseFloat(style.borderTopLeftRadius) + parseFloat(style.borderTopRightRadius) >= 6 &&
    (hasRealBackground(style) || style.backgroundImage.includes("gradient"))
  );
}

/** A `ul` can be formatting, or the message list itself, which has no markers. */
function isTextBlock(element: Element): boolean {
  if (!element.matches(TEXT_BLOCK)) return false;
  const item = element.matches("ul, ol") ? element.querySelector(":scope > li") : null;
  return !item || getComputedStyle(item).listStyleType !== "none";
}

function canGrowInto(element: HTMLElement | null): element is HTMLElement {
  return (
    element != null &&
    element !== document.body &&
    element !== document.documentElement &&
    !element.querySelector(TEXT_INPUT)
  );
}

/** The whole message around whatever small part of it was clicked. */
export function snapToMessage(target: HTMLElement): HTMLElement | null {
  if (!canGrowInto(target) || target.matches(TEXT_INPUT) || !target.textContent?.trim()) return null;

  // Formatted text: the element holding its paragraphs. Keep going outwards
  // only while that is itself part of a larger text, like an item in a list.
  let core: HTMLElement | null = null;
  let branch: HTMLElement = target;
  for (let node: HTMLElement | null = target; canGrowInto(node); node = node.parentElement) {
    const holdsText = [...node.children].some(isTextBlock) && !node.matches(TEXT_BLOCK);
    const partOfText =
      !core ||
      isTextBlock(branch) ||
      (branch === core && [...node.children].some((child) => child.matches("p")));
    if (holdsText && partOfText) core = node;
    branch = node;
  }
  if (!core) {
    core = target;
    while (getComputedStyle(core).display.startsWith("inline") && canGrowInto(core.parentElement)) {
      core = core.parentElement;
    }
  }

  // The painted bubble hugs that text. Anything much larger is a panel.
  const size = core.getBoundingClientRect();
  let node: HTMLElement | null = core;
  for (let depth = 0; depth < 5 && canGrowInto(node); depth += 1, node = node.parentElement) {
    const rect = node.getBoundingClientRect();
    if (rect.height > size.height + 120 || rect.width > size.width + 160) break;
    if (isPainted(node)) return node;
  }
  return core;
}

function sameBox(a: HTMLElement, b: HTMLElement): boolean {
  const one = a.getBoundingClientRect();
  const two = b.getBoundingClientRect();
  return (
    Math.abs(one.left - two.left) < 2 &&
    Math.abs(one.top - two.top) < 2 &&
    Math.abs(one.width - two.width) < 2 &&
    Math.abs(one.height - two.height) < 2
  );
}

/** Next element outwards that visibly differs. */
export function larger(current: HTMLElement): HTMLElement | null {
  let node = current.parentElement;
  while (canGrowInto(node) && sameBox(node, current)) node = node.parentElement;
  return canGrowInto(node) ? node : null;
}

/** Next element inwards, towards the spot that was clicked. */
export function smaller(current: HTMLElement, target: HTMLElement): HTMLElement | null {
  if (current === target || !current.contains(target)) return null;
  let next: HTMLElement | null = null;
  for (let node: HTMLElement | null = target; node && node !== current; node = node.parentElement) {
    if (!sameBox(node, current)) next = node;
  }
  return next && !getComputedStyle(next).display.startsWith("inline") ? next : null;
}
