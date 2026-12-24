import type { DetectedMessage, MessageRole } from "../types";
import { createElementKeys } from "../shared/keys";
import { isExtensionNode } from "../shared/dom";

/**
 * Telegram Web ships two separate apps with unrelated DOMs. The selectors come
 * from their public source code, checked December 2026.
 *
 * Web K, web.telegram.org/k (github.com/morethanwords/tweb, chat/bubbles.ts):
 *   .bubble.is-in|is-out[data-mid] > .bubble-content-wrapper
 *     > .bubble-content > .message (text, then .time) + .bubble-tail
 *
 * Web A, web.telegram.org/a (github.com/Ajaxy/telegram-tt, message/Message.tsx):
 *   .Message[.own][data-message-id] > .message-content-wrapper
 *     > .message-content.text > .content-inner > .text-content (text, .MessageMeta)
 *     + .svg-appendix (the tail)
 *
 * Only text bubbles are decorated, including replies, forwards and links.
 * Photos, videos, stickers, voice notes, files, polls and service notices
 * keep Telegram's own look, because their layout depends on its exact padding.
 */
interface TelegramClient {
  message: string;
  /** Kinds of message to leave alone, tested on the message element. */
  skipMessage: string;
  bubble: string;
  skipBubble?: string;
  content: string;
  /** Parts inside a bubble that need Telegram's own layout. */
  skipContaining: string;
  /** Text that is not part of what someone wrote. */
  meta: string;
  roleOf(message: HTMLElement): MessageRole;
  scroller: string;
}

const WEB_K: TelegramClient = {
  message: ".bubbles .bubble[data-mid]:is(.is-in, .is-out)",
  skipMessage: [
    ".service",
    ".is-date",
    ".is-fake",
    ".is-sponsored",
    ".just-media",
    ".sticker",
    ".emoji-big",
    ".photo",
    ".video",
    ".round",
    ".is-album",
    ".is-multiple-documents",
    ".voice-message",
    ".widget-message",
  ].join(),
  bubble: ":scope > .bubble-content-wrapper > .bubble-content",
  content: ":scope > .message",
  skipContaining:
    ".attachment, .document-container, audio-element, poll-element, .replies-footer",
  meta: ".time",
  roleOf: (message) => (message.classList.contains("is-out") ? "outgoing" : "incoming"),
  scroller: ".bubbles-scrollable",
};

const WEB_A: TelegramClient = {
  message: ".MessageList .Message[data-message-id]",
  skipMessage: ".SponsoredMessage, .is-album, .is-story-mention, .is-in-document-group",
  bubble: ":scope > .message-content-wrapper > .message-content.text.has-solid-background",
  skipBubble: [
    ".media:not(.web-page)",
    ".document:not(.web-page)",
    ".audio",
    ".voice",
    ".video",
    ".poll",
    ".contact",
    ".invoice",
    ".giveaway",
    ".story",
    ".has-widget",
    ".custom-shape",
    ".has-replies",
    ".unsupported",
  ].join(),
  content: ".text-content",
  skipContaining: "[data-bubble-tear]",
  meta: ".MessageMeta",
  roleOf: (message) => (message.classList.contains("own") ? "outgoing" : "incoming"),
  scroller: ".MessageList",
};

const CLIENTS = [WEB_K, WEB_A];

const keyOf = createElementKeys("telegram");

function hasText(content: HTMLElement, meta: string): boolean {
  const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeValue?.trim() && !node.parentElement?.closest(meta)) return true;
  }
  // Both apps can draw emoji as images.
  return [...content.querySelectorAll("img, custom-emoji-element, .custom-emoji")].some(
    (image) => !image.closest(meta),
  );
}

function readMessage(root: HTMLElement, client: TelegramClient): DetectedMessage | null {
  if (root.matches(client.skipMessage)) return null;
  const bubble = root.querySelector<HTMLElement>(client.bubble);
  if (!bubble || (client.skipBubble && bubble.matches(client.skipBubble))) return null;
  // Not opacity: new messages fade in, and nothing would re-check them after.
  if (bubble.getClientRects().length === 0) return null;
  if (bubble.querySelector(client.skipContaining)) return null;

  const content = bubble.querySelector<HTMLElement>(client.content);
  if (!content || !hasText(content, client.meta)) return null;

  return {
    // A sent message changes ID once the server confirms it, so follow the
    // element. An edit that rebuilds the element is simply a new bubble.
    key: keyOf(root),
    role: client.roleOf(root),
    bubble,
    content,
    turn: root,
    root,
  };
}

export function discoverTelegramMessages(root: ParentNode = document): DetectedMessage[] {
  const messages: DetectedMessage[] = [];
  for (const client of CLIENTS) {
    for (const element of root.querySelectorAll<HTMLElement>(client.message)) {
      if (isExtensionNode(element)) continue;
      const message = readMessage(element, client);
      if (message) messages.push(message);
    }
  }
  return messages;
}

export function findTelegramScroller(element: HTMLElement): HTMLElement | null {
  return element.closest<HTMLElement>(CLIENTS.map(({ scroller }) => scroller).join());
}
