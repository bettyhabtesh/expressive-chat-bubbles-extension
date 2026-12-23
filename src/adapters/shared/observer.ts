const OWN_DECORATION_SELECTOR = ".ecb-site-decor, [data-ecb-site-decor]";

function isOwnDecoration(node: Node): boolean {
  return (
    node instanceof Element &&
    (node.matches(OWN_DECORATION_SELECTOR) ||
      node.closest(OWN_DECORATION_SELECTOR) != null)
  );
}

export interface SiteObserverOptions {
  /** Site attributes that can change message readiness, role, or streaming state. */
  observedAttributes?: readonly string[];
}

/**
 * Observe a site's DOM with rAF-batched notifications.
 *
 * - Ignores our own injected decoration nodes so we never loop, except when a
 *   decoration is removed (site reconciliation can remove foreign children),
 *   in which case we notify so the controller can reattach it.
 * - Does not observe class/style mutations (high volume); ResizeObserver on
 *   each bubble handles streaming growth.
 * - Detects SPA URL changes that do not trigger a full page load.
 */
export function observeSiteDom(
  onChange: () => void,
  options: SiteObserverOptions = {},
): () => void {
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
        if (!relevant && record.removedNodes.length > 0) {
          // Relevant when site content changed, or when site reconciliation
          // stripped our overlay and the controller must reattach it.
          relevant = true;
        }
      }

      if (relevant) {
        schedule();
        break;
      }
    }
  });

  const root = document.body ?? document.documentElement;
  if (!root) return () => {};
  const observerOptions: MutationObserverInit = {
    childList: true,
    subtree: true,
  };
  const attributes = options.observedAttributes ?? [];
  if (attributes.length > 0) {
    observerOptions.attributes = true;
    observerOptions.attributeFilter = [...attributes];
  }
  observer.observe(root, observerOptions);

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
