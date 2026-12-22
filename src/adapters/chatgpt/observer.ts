const OBSERVED_ATTRIBUTES = [
  "data-message-author-role",
  "data-message-id",
  "data-turn-id",
  "data-chatgpt-search-unit-key",
  "data-testid",
];

const OWN_DECORATION_SELECTOR = ".ecb-site-decor, [data-ecb-site-decor]";

function isOwnDecoration(node: Node): boolean {
  if (!(node instanceof Element)) return false;
  return node.matches(OWN_DECORATION_SELECTOR) || node.closest(OWN_DECORATION_SELECTOR) != null;
}

/**
 * Observe ChatGPT's React-managed DOM with rAF-batched notifications.
 *
 * - Ignores our own injected decoration nodes so we never loop, EXCEPT when a
 *   decoration was removed (React reconciliation can remove foreign children),
 *   in which case we notify so the controller can reattach it.
 * - Does not observe class/style/text mutations (high volume, unnecessary:
 *   ResizeObserver on each message target handles streaming growth).
 * - Also detects SPA URL changes that do not trigger a full page load.
 */
export function observeChatGpt(onChange: () => void): () => void {
  let disposed = false;
  let scheduled = false;
  let lastUrl = location.href;

  const fire = () => {
    scheduled = false;
    if (!disposed) onChange();
  };

  const schedule = () => {
    if (disposed || scheduled) return;
    scheduled = true;
    requestAnimationFrame(fire);
  };

  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (isOwnDecoration(record.target)) continue;
      let relevant = false;
      if (record.type === "attributes") {
        relevant = true;
      } else {
        for (const node of record.addedNodes) {
          if (!isOwnDecoration(node)) {
            relevant = true;
            break;
          }
        }
        if (!relevant) {
          for (const node of record.removedNodes) {
            // Relevant when site content changed, or when React stripped our
            // own overlay (we must reattach without recreating state).
            relevant = true;
            if (relevant) break;
          }
        }
      }
      if (relevant) {
        schedule();
        break;
      }
    }
  });

  const root = document.body ?? document.documentElement;
  observer.observe(root, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: OBSERVED_ATTRIBUTES,
  });

  const onNavigation = () => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      schedule();
    }
  };
  window.addEventListener("popstate", onNavigation);
  window.addEventListener("hashchange", onNavigation);
  const urlPoll = window.setInterval(onNavigation, 1500);

  return () => {
    disposed = true;
    observer.disconnect();
    window.removeEventListener("popstate", onNavigation);
    window.removeEventListener("hashchange", onNavigation);
    window.clearInterval(urlPoll);
  };
}
