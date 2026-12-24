/** Nearest ancestor that actually scrolls vertically. */
export function nearestScroller(element: HTMLElement): HTMLElement | null {
  for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
    if (node.scrollHeight <= node.clientHeight) continue;
    const { overflowY } = getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") return node;
  }
  return null;
}

/**
 * Remember where the reader is; the returned function puts them back after
 * message heights changed. At the bottom they stay at the bottom, otherwise
 * the first visible message keeps its place.
 */
export function holdScroll(
  scroller: HTMLElement,
  elements: Iterable<HTMLElement>,
): () => void {
  // These lists keep themselves pinned to the newest message.
  if (getComputedStyle(scroller).flexDirection === "column-reverse") return () => {};

  const fromBottom = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
  if (fromBottom < 8) {
    return () => {
      scroller.scrollTop = scroller.scrollHeight;
      const settled = scroller.scrollTop;
      // Bubble padding depends on bubble size, so it settles one frame later.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (Math.abs(scroller.scrollTop - settled) < 2) {
            scroller.scrollTop = scroller.scrollHeight;
          }
        }),
      );
    };
  }

  const view = scroller.getBoundingClientRect();
  for (const element of elements) {
    const rect = element.getBoundingClientRect();
    if (rect.bottom <= view.top || rect.top >= view.bottom) continue;
    return () => {
      if (!element.isConnected) return;
      const moved = element.getBoundingClientRect().top - rect.top;
      if (Math.abs(moved) > 0.5) scroller.scrollTop += moved;
    };
  }
  return () => {};
}
