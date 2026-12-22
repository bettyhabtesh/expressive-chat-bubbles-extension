import ecbBaseCss from "@/src/bubbles/styles/ecb-base.css?inline";
import type { BubbleSide, BubbleStyle } from "@/src/bubbles/types";
import { surfaceToCssVars } from "@/src/bubbles/utils/mergeStyle";
import {
  applyCssVars,
  createDecorationLayer,
  createSunnyFuzzFilter,
  nextFuzzId,
  resolveDecorationLayers,
  type DecorationLayer,
} from "./renderBubble";
import { getShapeScopedCss } from "./shapeStyles";

/**
 * Website-compatible rendering mode.
 *
 * Unlike `renderBubble()` (which owns and renders the message text), this mode
 * renders a theme's visual shell — surface, tail, accents, character art — into
 * an isolated Shadow DOM overlay behind an existing website message. The site's
 * own text, links, code, images, buttons, selection, and copy behavior are never
 * moved, replaced, or wrapped.
 */

const INTEGRATION_CSS = `
  :host {
    position: absolute;
    z-index: -1;
    pointer-events: none;
    overflow: visible;
    box-sizing: border-box;
    contain: layout style;
  }
  /* The shell fills the decorated message's real box rather than sizing to text. */
  .ecb-ext-root {
    display: block;
    width: 100%;
    height: 100%;
    max-width: none;
    min-width: 0;
  }
  .ecb-ext-root[data-ecb-side="incoming"],
  .ecb-ext-root[data-ecb-side="outgoing"] {
    align-self: stretch;
  }
  .ecb-ext-frame {
    width: 100%;
    height: 100%;
    max-width: none;
  }
  .ecb-ext-surface {
    width: 100%;
    height: 100%;
    max-width: none;
    min-height: 0;
  }
  .ecb-ext-root[data-ecb-variant] .ecb-ext-surface {
    /* Additive decoration mode: never paint over the site's own bubble or text colors.
       Theme geometry, tail, rim accents, and character art keep all configured values.
       Specificity matches shape rules and appears after them so gradients stay behind. */
    background: transparent;
    background-image: none;
    box-shadow: none;
  }
  /* No message content is rendered here; the website owns all text and markup. */
  .ecb-ext-content {
    display: none;
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation: none !important;
    }
  }
`;

let sharedShadowCss: string | null = null;
function getShadowCss(): string {
  if (sharedShadowCss == null) {
    sharedShadowCss = `${ecbBaseCss}\n\n${getShapeScopedCss()}\n\n${INTEGRATION_CSS}`;
  }
  return sharedShadowCss;
}

/** Nearest ancestor that establishes the containing block for absolute positioning. */
function findContainingBlock(el: HTMLElement): HTMLElement {
  let current: HTMLElement | null = el.parentElement;
  while (current) {
    const cs = getComputedStyle(current);
    if (
      cs.position !== "static" ||
      cs.transform !== "none" ||
      cs.filter !== "none" ||
      cs.contain.includes("paint") ||
      cs.contain.includes("layout") ||
      cs.willChange.includes("transform")
    ) {
      return current;
    }
    current = current.parentElement;
  }
  return document.body;
}

/** Convert a viewport rect to coordinates inside an absolute-positioning container. */
function rectInContainer(
  rect: DOMRect,
  container: HTMLElement,
): { left: number; top: number } {
  const cRect = container.getBoundingClientRect();
  // documentElement has no meaningful scrollTop in some engines; use scrollingElement.
  const scrollEl = document.scrollingElement as HTMLElement | null;
  const scrollLeft =
    container === document.documentElement ? (scrollEl?.scrollLeft ?? 0) : container.scrollLeft;
  const scrollTop =
    container === document.documentElement ? (scrollEl?.scrollTop ?? 0) : container.scrollTop;
  return {
    left: Math.round((rect.left - cRect.left - container.clientLeft + scrollLeft) * 100) / 100,
    top: Math.round((rect.top - cRect.top - container.clientTop + scrollTop) * 100) / 100,
  };
}

export interface DecorateMessageOptions {
  style: BubbleStyle;
  side: BubbleSide;
  /** The website element whose visible box the shell should match. */
  target: HTMLElement;
  /** Optional anchor for finding the containing block (defaults to target). */
  host?: HTMLElement;
}

export interface MessageDecoration {
  overlay: HTMLDivElement;
  root: HTMLElement;
  setStyle(style: BubbleStyle): void;
  setSide(side: BubbleSide): void;
  /** Recompute overlay geometry from the live target element. */
  syncGeometry(): void;
  destroy(): void;
}

export function decorateMessage(options: DecorateMessageOptions): MessageDecoration {
  let style = options.style;
  let side = options.side;
  const animated = style.animated ?? false;
  const fuzzId = nextFuzzId();
  const target = options.target;
  const container = findContainingBlock(options.host ?? target);

  const overlay = document.createElement("div");
  overlay.className = "ecb-site-decor";
  overlay.setAttribute("data-ecb-site-decor", "true");
  overlay.setAttribute("aria-hidden", "true");
  overlay.style.pointerEvents = "none";

  const shadow = overlay.attachShadow({ mode: "open" });
  const styleEl = document.createElement("style");
  styleEl.textContent = getShadowCss();
  shadow.appendChild(styleEl);

  const root = document.createElement("div");
  root.className = "ecb-ext-root";
  const frame = document.createElement("div");
  frame.className = "ecb-ext-frame";
  const surface = document.createElement("div");
  surface.className = "ecb-ext-surface";
  const content = document.createElement("div");
  content.className = "ecb-ext-content";
  frame.appendChild(surface);
  root.appendChild(frame);
  shadow.appendChild(root);

  let sunnyFilter: SVGSVGElement | null = null;

  function syncStructure(): void {
    const shape = style.shape ?? "default";
    root.dataset.ecbVariant = style.id;
    root.dataset.ecbShape = shape;
    root.dataset.ecbSide = side;
    root.dataset.ecbAnimated = animated ? "true" : "false";
    applyCssVars(root, surfaceToCssVars(style.bubble));

    if (shape === "sunny") {
      if (!sunnyFilter) {
        sunnyFilter = createSunnyFuzzFilter(fuzzId);
        root.insertBefore(sunnyFilter, frame);
      }
      surface.style.setProperty("--ecb-sunny-fuzz", `url(#${fuzzId})`);
    } else {
      sunnyFilter?.remove();
      sunnyFilter = null;
      surface.style.removeProperty("--ecb-sunny-fuzz");
    }

    const { behind, front }: Record<DecorationLayer, ReturnType<typeof resolveDecorationLayers>["front"]> =
      resolveDecorationLayers(style, side);
    surface.replaceChildren();
    const behindLayer = createDecorationLayer(behind, "behind");
    const frontLayer = createDecorationLayer(front, "front");
    if (behindLayer) surface.appendChild(behindLayer);
    surface.appendChild(content);
    if (frontLayer) surface.appendChild(frontLayer);
  }

  const applySize = () => {
    const w = Math.max(0, surface.offsetWidth);
    const h = Math.max(0, surface.offsetHeight);
    root.style.setProperty("--ecb-cw", `${w}px`);
    root.style.setProperty("--ecb-ch", `${h}px`);
  };

  const syncGeometry = () => {
    if (!target.isConnected || !overlay.isConnected) return;
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      overlay.style.display = "none";
      return;
    }
    overlay.style.display = "";
    const { left, top } = rectInContainer(rect, container);
    overlay.style.left = `${left}px`;
    overlay.style.top = `${top}px`;
    overlay.style.width = `${Math.round(rect.width * 100) / 100}px`;
    overlay.style.height = `${Math.round(rect.height * 100) / 100}px`;
    applySize();
  };

  syncStructure();
  container.insertBefore(overlay, container.firstChild);
  syncGeometry();

  let ro: ResizeObserver | null = null;
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(() => syncGeometry());
    ro.observe(target);
    ro.observe(surface);
  }
  window.addEventListener("resize", syncGeometry, { passive: true });
  window.addEventListener("scroll", syncGeometry, { passive: true, capture: true });
  requestAnimationFrame(syncGeometry);

  return {
    overlay,
    root,
    setStyle(nextStyle: BubbleStyle) {
      style = nextStyle;
      syncStructure();
      requestAnimationFrame(() => {
        syncGeometry();
      });
    },
    setSide(nextSide: BubbleSide) {
      if (side === nextSide) return;
      side = nextSide;
      syncStructure();
      requestAnimationFrame(syncGeometry);
    },
    syncGeometry,
    destroy() {
      ro?.disconnect();
      ro = null;
      window.removeEventListener("resize", syncGeometry);
      window.removeEventListener("scroll", syncGeometry, true);
      overlay.remove();
    },
  };
}
