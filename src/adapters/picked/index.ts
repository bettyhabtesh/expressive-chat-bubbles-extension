import { matchRule } from "@/src/picker/match";
import type { SiteRule } from "@/src/picker/rules";
import { genericAdapter, installStyles } from "../generic";
import { createElementKeys } from "../shared/keys";
import type { SiteAdapter } from "../types";

/**
 * Finds messages the way the user pointed them out. When the site has changed
 * and nothing matches any more, automatic detection takes over.
 */
export function createPickedAdapter(rule: SiteRule): SiteAdapter {
  const keyOf = createElementKeys("picked");
  return {
    ...genericAdapter,
    id: "picked",
    name: "Picked by you",
    discoverMessages() {
      const found = matchRule(document, rule);
      if (found.length === 0) return genericAdapter.discoverMessages();
      installStyles();
      return found.map(({ element, role }) => ({
        key: keyOf(element),
        role,
        bubble: element,
        content: element,
        turn: element,
        root: element,
      }));
    },
  };
}
