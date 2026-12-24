import type { MessageRole } from "../types";

/**
 * Who sent a message, according to markup that says so outright. Matching is on
 * whole words of attribute values and class names, never on fragments: a
 * `user-message` is a message, a `user-message-count` is not.
 */
const AUTHOR_ATTRIBUTES = [
  "data-message-author-role",
  "data-message-author",
  "data-message-role",
  "data-message-sender",
  "data-author-role",
  "data-sender-role",
  "data-sender-type",
  "data-sender",
  "data-author",
  "data-role",
];
const OWN_ATTRIBUTES = ["data-from-me", "data-is-own", "data-is-own-message", "data-is-self"];
const NAME_ATTRIBUTES = ["data-testid", "data-test-id", "data-content"];

const OUTGOING_AUTHOR = /^(user|human|me|self)$/;
const INCOMING_AUTHOR = /^(assistant|ai|bot|model)$/;

const NOUN = "(?:message|msg|bubble|turn)";
const OUTGOING_NAME = new RegExp(
  `^(?:(?:chat-)?(?:user|human|own|my|self|outgoing)-(?:${NOUN}|query|prompt)|(?:chat-)?${NOUN}-(?:user|human|own|self|me|out|outgoing))$`,
);
const INCOMING_NAME = new RegExp(
  `^(?:(?:chat-)?(?:assistant|ai|bot|model|incoming)-(?:${NOUN}|response|reply|answer)|(?:chat-)?${NOUN}-(?:assistant|ai|bot|model|in|incoming))$`,
);

/** Elements worth testing; `roleFromMarkup` makes the actual decision. */
export const ROLE_CANDIDATES = [
  ...AUTHOR_ATTRIBUTES.map((name) => `[${name}]`),
  ...OWN_ATTRIBUTES.map((name) => `[${name}]`),
  ...[...NAME_ATTRIBUTES, "class"].flatMap((name) =>
    ["message", "msg", "bubble", "turn", "query", "prompt", "response", "reply", "answer"].map(
      (word) => `[${name}*="${word}" i]`,
    ),
  ),
].join();

/** `group/userMessage_x1y2` becomes `user-message` and `x1y2`. */
function words(value: string): string[] {
  return value
    .split(/[\s/]+|_+/)
    .map((part) =>
      part
        .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
        .toLowerCase()
        .replace(/-{2,}/g, "-"),
    )
    .filter(Boolean);
}

function roleFromName(value: string | null): MessageRole | null {
  if (!value) return null;
  const parts = words(value);
  const outgoing = parts.some((part) => OUTGOING_NAME.test(part));
  const incoming = parts.some((part) => INCOMING_NAME.test(part));
  if (outgoing === incoming) return null;
  return outgoing ? "outgoing" : "incoming";
}

export function roleFromMarkup(element: Element): MessageRole | null {
  for (const name of AUTHOR_ATTRIBUTES) {
    const value = element.getAttribute(name)?.toLowerCase();
    if (!value) continue;
    if (OUTGOING_AUTHOR.test(value)) return "outgoing";
    if (INCOMING_AUTHOR.test(value)) return "incoming";
  }
  for (const name of OWN_ATTRIBUTES) {
    const value = element.getAttribute(name);
    if (value === "true") return "outgoing";
    if (value === "false") return "incoming";
  }
  for (const name of [...NAME_ATTRIBUTES, "class"]) {
    const role = roleFromName(element.getAttribute(name));
    if (role) return role;
  }
  return null;
}
