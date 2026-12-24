import { createElementKeys } from "../shared/keys";
import { observeSiteDom } from "../shared/observer";
import { nearestScroller } from "../shared/scroll";
import { createStyleInstaller } from "../shared/styles";
import type { DetectedMessage, SiteAdapter } from "../types";
import { findGenericBubble } from "./bubble";
import { detectConversation } from "./detect";
import integrationCss from "./integration.css?inline";

/** Reading a whole page costs more than a dedicated adapter's lookups. */
const MIN_INTERVAL_MS = 250;

/** Also used for messages the user picked, which can be on any site. */
export const installStyles = createStyleInstaller("ecb-generic-integration-styles", integrationCss);
const keyOf = createElementKeys("generic");
let confirmed = false;

/**
 * Fallback for sites without an adapter of their own. Not registered: it is
 * only used when no dedicated adapter handles the page.
 */
export const genericAdapter: SiteAdapter = {
  id: "generic",
  name: "Other chat sites",
  matches: [],
  matchesUrl: () => true,
  discoverMessages() {
    const found = detectConversation(document, confirmed);
    if (found.length > 0) {
      confirmed = true;
      installStyles();
    }
    const messages: DetectedMessage[] = [];
    for (const { element, role, bubble: known } of found) {
      const bubble = known ?? findGenericBubble(element);
      if (!bubble) continue;
      messages.push({
        key: keyOf(element),
        role,
        bubble,
        content: bubble,
        turn: element,
        root: element,
      });
    }
    return messages;
  },
  observe(onChange) {
    let timer: number | undefined;
    const stop = observeSiteDom(() => {
      timer ??= window.setTimeout(() => {
        timer = undefined;
        onChange();
      }, MIN_INTERVAL_MS);
    });
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  },
  scrollContainerOf: nearestScroller,
};
