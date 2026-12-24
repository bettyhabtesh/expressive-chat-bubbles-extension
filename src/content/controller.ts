import type { DetectedMessage, MessageRole, SiteAdapter } from "@/src/adapters/types";
import { holdScroll } from "@/src/adapters/shared/scroll";
import { getBubbleStyle } from "@/src/bubbles/themes/registry";
import type { BubbleStyle } from "@/src/bubbles/types";
import { decorateMessage, type MessageDecoration } from "@/src/engine/decorateMessage";
import {
  DEFAULT_SETTINGS,
  getSettings,
  subscribeSettings,
  type ExtensionSettings,
} from "@/src/settings/storage";

interface ActiveDecoration {
  decoration: MessageDecoration;
  role: MessageRole;
  bubble: HTMLElement;
  turn: HTMLElement;
  styleId: string;
}

function resolveStyle(themeId: string): BubbleStyle {
  return (
    getBubbleStyle(themeId) ??
    getBubbleStyle(DEFAULT_SETTINGS.outgoingTheme) ??
    getBubbleStyle(DEFAULT_SETTINGS.incomingTheme)!
  );
}

/**
 * Generic website controller: reconciles discovered messages with active
 * decorations and applies current settings without touching site DOM content.
 */
export function createSiteController(adapter: SiteAdapter): {
  start(): Promise<void>;
  updateSettings(settings: ExtensionSettings): void;
  destroy(): void;
} {
  const active = new Map<string, ActiveDecoration>();
  let settings: ExtensionSettings | null = null;
  let cleanups: Array<() => void> = [];
  let syncScheduled = false;

  /** Keep the reader's place on sites whose adapter names a scroll container. */
  function hold(elements: HTMLElement[]): () => void {
    const scroller = elements[0] && adapter.scrollContainerOf?.(elements[0]);
    return scroller ? holdScroll(scroller, elements) : () => {};
  }

  function removeAll(): void {
    if (active.size === 0) return;
    const release = hold([...active.values()].map((entry) => entry.bubble));
    for (const entry of active.values()) entry.decoration.destroy();
    active.clear();
    release();
  }

  function isWanted(role: MessageRole, current: ExtensionSettings): boolean {
    return role === "outgoing" ? current.outgoingEnabled : current.incomingEnabled;
  }

  function isCurrent(entry: ActiveDecoration, message: DetectedMessage): boolean {
    return entry.bubble === message.bubble && entry.turn === message.turn;
  }

  function syncNow(): void {
    syncScheduled = false;
    const current = settings;
    if (
      !current?.enabled ||
      (!current.outgoingEnabled && !current.incomingEnabled)
    ) {
      removeAll();
      return;
    }

    const messages = adapter
      .discoverMessages()
      .filter((message) => isWanted(message.role, current));
    const byKey = new Map(messages.map((message) => [message.key, message]));
    const styleFor = {
      outgoing: resolveStyle(current.outgoingTheme),
      incoming: resolveStyle(current.incomingTheme),
    };

    const stale = [...active].filter(([key, entry]) => {
      const message = byKey.get(key);
      return !message || !isCurrent(entry, message) || !entry.bubble.isConnected;
    });
    const changesLayout =
      stale.length > 0 ||
      messages.some(({ key, role }) => active.get(key)?.styleId !== styleFor[role].id);
    const release = changesLayout ? hold(messages.map((m) => m.bubble)) : null;

    for (const [key, entry] of stale) {
      entry.decoration.destroy();
      active.delete(key);
    }

    for (const message of messages) {
      const style = styleFor[message.role];
      const existing = active.get(message.key);
      if (existing) {
        if (existing.role !== message.role) {
          existing.role = message.role;
          existing.decoration.setSide(message.role);
        }
        if (existing.styleId !== style.id) {
          existing.styleId = style.id;
          existing.decoration.setStyle(style);
        }
        // React can reconcile children and remove our overlay node; reattach
        // in place without destroying/recreating (prevents flicker/double state).
        if (!existing.decoration.overlay.isConnected) {
          existing.decoration.reattach();
        }
        continue;
      }

      active.set(message.key, {
        decoration: decorateMessage({
          style,
          side: message.role,
          bubble: message.bubble,
        }),
        role: message.role,
        bubble: message.bubble,
        turn: message.turn,
        styleId: style.id,
      });
    }
    release?.();
  }

  function scheduleSync(): void {
    if (syncScheduled) return;
    syncScheduled = true;
    requestAnimationFrame(syncNow);
  }

  return {
    async start(): Promise<void> {
      settings = await getSettings();
      scheduleSync();
      cleanups.push(subscribeSettings((next) => {
        settings = next;
        scheduleSync();
      }));
      cleanups.push(adapter.observe(scheduleSync));
    },
    updateSettings(next: ExtensionSettings): void {
      settings = next;
      scheduleSync();
    },
    destroy(): void {
      for (const cleanup of cleanups) cleanup();
      cleanups = [];
      // A sync may still be queued; without settings it only cleans up.
      settings = null;
      removeAll();
    },
  };
}
