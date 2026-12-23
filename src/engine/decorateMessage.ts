import ecbBaseCss from "@/src/bubbles/styles/ecb-base.css?inline";
import type { BubbleSide, BubbleStyle } from "@/src/bubbles/types";
import {
  messageTextIsWhite,
  observeBackgroundTone,
  syncAdaptiveDecorations,
} from "@/src/bubbles/utils/backgroundTone";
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
 * Website-compatible rendering mode (full character bubble).
 *
 * Renders the complete theme visual shell — surface background, gradients,
 * borders, tail, accents, and character art — inside a Shadow DOM overlay
 * inserted as the first child of the website's bubble element. The website's
 * original message DOM is never replaced or reparented; the host's padding and
 * background are instead controlled by scoped CSS variables derived from the
 * theme's computed surface/frame styles so text sits exactly inside the bubble.
 */

const INTEGRATION_CSS = `
  :host {
    position: absolute;
    z-index: -1;
    pointer-events: none;
    overflow: visible;
    contain: layout style;
    box-sizing: border-box;
  }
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
  /* The website owns the message text; never duplicate it here. */
  .ecb-ext-content {
    display: none;
  }
`;

let sharedShadowCss: string | null = null;
function getShadowCss(): string {
  if (sharedShadowCss == null) {
    sharedShadowCss = `${ecbBaseCss}\n\n${getShapeScopedCss()}\n\n${INTEGRATION_CSS}`;
  }
  return sharedShadowCss;
}

function setVar(el: HTMLElement, name: string, value: string): void {
  if (el.style.getPropertyValue(name) !== value) {
    el.style.setProperty(name, value);
  }
}

function px(n: number): string {
  return `${Math.round(n * 100) / 100}px`;
}

export interface DecorateMessageOptions {
  style: BubbleStyle;
  side: BubbleSide;
  /** Website element that owns the visible message box (becomes the bubble host). */
  bubble: HTMLElement;
}

export interface MessageDecoration {
  overlay: HTMLDivElement;
  root: HTMLElement;
  /** The bubble host this decoration is attached to. */
  bubble: HTMLElement;
  setStyle(style: BubbleStyle): void;
  setSide(side: BubbleSide): void;
  /** Reattach overlay after React reconciliation removed it. */
  reattach(): void;
  /** Recompute resolved theme padding, inset, and frame geometry. */
  syncGeometry(): void;
  destroy(): void;
}

export function decorateMessage(options: DecorateMessageOptions): MessageDecoration {
  let style = options.style;
  let side = options.side;
  const fuzzId = nextFuzzId();
  const bubble = options.bubble;

  const previousBubbleAttr = bubble.getAttribute("data-ecb-site-bubble");
  bubble.setAttribute("data-ecb-site-bubble", "true");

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
  let stopBackgroundObserver: (() => void) | null = null;

  function syncTextContrast(): void {
    const forcedWhiteText = style.id === "fro" && messageTextIsWhite(bubble, overlay);
    if (forcedWhiteText) {
      root.dataset.ecbWhiteText = "true";
    } else {
      delete root.dataset.ecbWhiteText;
    }
  }

  function syncBackgroundTone(): void {
    if (!root.isConnected || !overlay.isConnected) return;
    syncAdaptiveDecorations(surface, root);
    syncTextContrast();
    if (!stopBackgroundObserver) {
      stopBackgroundObserver = observeBackgroundTone(root, syncBackgroundTone);
    }
  }

  function syncStructure(): void {
    const shape = style.shape ?? "default";
    root.dataset.ecbVariant = style.id;
    root.dataset.ecbShape = shape;
    root.dataset.ecbSide = side;
    bubble.setAttribute("data-ecb-site-side", side);
    root.dataset.ecbAnimated = style.animated ? "true" : "false";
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

  /** Push the theme's resolved visual metrics onto the site's bubble host. */
  const syncGeometry = () => {
    if (!bubble.isConnected || !overlay.isConnected) return;
    const rect = bubble.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      overlay.style.display = "none";
      return;
    }
    overlay.style.display = "";

    // --ecb-cw/--ecb-ch drive all responsive clamps in the shape stylesheets.
    setVar(root, "--ecb-cw", px(bubble.offsetWidth));
    setVar(root, "--ecb-ch", px(bubble.offsetHeight));

    const frameCs = getComputedStyle(frame);
    const surfaceCs = getComputedStyle(surface);

    const fTop = parseFloat(frameCs.paddingTop) || 0;
    const fRight = parseFloat(frameCs.paddingRight) || 0;
    const fBottom = parseFloat(frameCs.paddingBottom) || 0;
    const fLeft = parseFloat(frameCs.paddingLeft) || 0;

    // The overlay covers the bubble box plus the theme's frame overflow room.
    overlay.style.top = px(-fTop);
    overlay.style.right = px(-fRight);
    overlay.style.bottom = px(-fBottom);
    overlay.style.left = px(-fLeft);

    // The site's bubble becomes the theme surface's content box.
    setVar(bubble, "--ecb-site-pad-top", surfaceCs.paddingTop);
    setVar(bubble, "--ecb-site-pad-right", surfaceCs.paddingRight);
    setVar(bubble, "--ecb-site-pad-bottom", surfaceCs.paddingBottom);
    setVar(bubble, "--ecb-site-pad-left", surfaceCs.paddingLeft);
    setVar(bubble, "--ecb-site-frame-pad-top", px(fTop));
    setVar(bubble, "--ecb-site-frame-pad-right", px(fRight));
    setVar(bubble, "--ecb-site-frame-pad-bottom", px(fBottom));
    setVar(bubble, "--ecb-site-frame-pad-left", px(fLeft));
    setVar(bubble, "--ecb-site-color", surfaceCs.color);
    setVar(bubble, "--ecb-site-font-size", surfaceCs.fontSize);
    setVar(bubble, "--ecb-site-font-weight", surfaceCs.fontWeight);
    setVar(bubble, "--ecb-site-line-height", surfaceCs.lineHeight);
    setVar(bubble, "--ecb-site-letter-spacing", surfaceCs.letterSpacing);
    const bubbleVars = surfaceToCssVars(style.bubble);
    setVar(bubble, "--ecb-site-min-width", bubbleVars["--ecb-min-width"] ?? "0px");
    setVar(bubble, "--ecb-site-min-height", bubbleVars["--ecb-min-height"] ?? "0px");

    // Reserve the overhang on the bubble itself. ChatGPT clips some wrappers
    // around a message, so space added outside them would cut the art off.
    setVar(bubble, "--ecb-site-margin-top", px(fTop + 4));
    setVar(bubble, "--ecb-site-margin-bottom", px(fBottom + 6));
    syncBackgroundTone();
  };

  syncStructure();
  bubble.insertBefore(overlay, bubble.firstChild);
  syncGeometry();

  let ro: ResizeObserver | null = null;
  let syncQueued = false;
  const queueSync = () => {
    if (syncQueued) return;
    syncQueued = true;
    requestAnimationFrame(() => {
      syncQueued = false;
      syncGeometry();
    });
  };

  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(queueSync);
    ro.observe(bubble);
    ro.observe(surface);
  }

  // Only animate characters the user can see.
  let io: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== "undefined") {
    io = new IntersectionObserver(
      (entries) => {
        root.dataset.ecbPaused = entries.at(-1)?.isIntersecting ? "false" : "true";
      },
      { rootMargin: "160px" },
    );
    io.observe(bubble);
  }
  window.addEventListener("resize", queueSync, { passive: true });
  queueSync();

  return {
    overlay,
    root,
    bubble,
    setStyle(nextStyle: BubbleStyle) {
      style = nextStyle;
      syncStructure();
      queueSync();
    },
    setSide(nextSide: BubbleSide) {
      if (side === nextSide) return;
      side = nextSide;
      syncStructure();
      queueSync();
    },
    reattach() {
      if (!overlay.isConnected && bubble.isConnected) {
        bubble.insertBefore(overlay, bubble.firstChild);
        queueSync();
      }
    },
    syncGeometry: queueSync,
    destroy() {
      ro?.disconnect();
      ro = null;
      stopBackgroundObserver?.();
      stopBackgroundObserver = null;
      io?.disconnect();
      io = null;
      window.removeEventListener("resize", queueSync);
      overlay.remove();
      for (const name of [
        "--ecb-site-pad-top",
        "--ecb-site-pad-right",
        "--ecb-site-pad-bottom",
        "--ecb-site-pad-left",
        "--ecb-site-frame-pad-top",
        "--ecb-site-frame-pad-right",
        "--ecb-site-frame-pad-bottom",
        "--ecb-site-frame-pad-left",
        "--ecb-site-color",
        "--ecb-site-font-size",
        "--ecb-site-font-weight",
        "--ecb-site-line-height",
        "--ecb-site-letter-spacing",
        "--ecb-site-min-width",
        "--ecb-site-min-height",
        "--ecb-site-margin-top",
        "--ecb-site-margin-bottom",
      ]) {
        bubble.style.removeProperty(name);
      }
      bubble.removeAttribute("data-ecb-site-side");
      if (previousBubbleAttr == null) bubble.removeAttribute("data-ecb-site-bubble");
      else bubble.setAttribute("data-ecb-site-bubble", previousBubbleAttr);

    },
  };
}
