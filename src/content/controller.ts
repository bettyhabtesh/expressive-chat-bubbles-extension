import type { SiteAdapter, MessageRole } from "@/src/adapters/types";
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

  function removeAll(): void {
    for (const entry of active.values()) entry.decoration.destroy();
    active.clear();
  }

  function removeStale(validKeys: Set<string>): void {
    for (const [key, entry] of active) {
      if (
        !validKeys.has(key) ||
        !entry.bubble.isConnected ||
        !entry.turn.isConnected
      ) {
        entry.decoration.destroy();
        active.delete(key);
      }
    }
  }

  function syncNow(): void {
    syncScheduled = false;
    if (!settings || !settings.enabled || !settings.sites[adapter.id]) {
      removeAll();
      return;
    }

    const messages = adapter.discoverMessages();
    const validKeys = new Set(messages.map((m) => m.key));
    removeStale(validKeys);

    // Batch DOM work: apply style updates and create missing overlays.
    for (const message of messages) {
      const themeId =
        message.role === "outgoing" ? settings.outgoingTheme : settings.incomingTheme;
      const style = resolveStyle(themeId);

      const existing = active.get(message.key);
      if (
        existing &&
        existing.bubble === message.bubble &&
        existing.turn === message.turn
      ) {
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

      if (existing) {
        existing.decoration.destroy();
        active.delete(message.key);
      }

      const decoration = decorateMessage({
        style,
        side: message.role,
        bubble: message.bubble,
        turn: message.turn,
      });
      active.set(message.key, {
        decoration,
        role: message.role,
        bubble: message.bubble,
        turn: message.turn,
        styleId: style.id,
      });
    }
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
      removeAll();
    },
  };
}
