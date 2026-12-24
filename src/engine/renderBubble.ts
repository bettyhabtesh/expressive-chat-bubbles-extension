import type { BubbleSide, BubbleStyle, BubbleDecoration } from "@/src/bubbles/types";
import { resolveDecorationStyle } from "@/src/bubbles/utils/decorationPosition";
import { surfaceToCssVars } from "@/src/bubbles/utils/mergeStyle";
import { mirrorDecorations } from "@/src/bubbles/utils/mirrorDecorations";
import {
  observeBackgroundTone,
  syncAdaptiveDecorations,
} from "@/src/bubbles/utils/backgroundTone";

export type DecorationLayer = "behind" | "front";

export interface RenderBubbleOptions {
  /** Resolved theme/style definition to render. */
  style: BubbleStyle;
  /** Message text. Rendered as text nodes (no HTML interpretation). */
  message: string;
  /** Visual side/layout. */
  side?: BubbleSide;
  /** Override animation; defaults to style.animated. */
  animated?: boolean;
  /** Extra class name on the root element. */
  className?: string;
}

export interface RenderedBubble {
  root: HTMLDivElement;
  /** Update message text without rebuilding the bubble. */
  setMessage(message: string): void;
  /** Update side/layout (re-renders decorations for mirroring). */
  setSide(side: BubbleSide): void;
  /** Update theme/style in place. */
  setStyle(style: BubbleStyle): void;
  /** Return the decoration layer for a theme definition/visual side. */
  getDecorationLayers(): Record<DecorationLayer, BubbleDecoration[]>;
  /** Disconnect observers and remove DOM references. */
  destroy(): void;
}

export function applyCssVars(el: HTMLElement, vars: Record<string, string>): void {
  // Clear previous --ecb-* vars we may have set (except measured size which is managed separately).
  for (const name of Array.from(el.style)) {
    if (name.startsWith("--ecb-") && name !== "--ecb-cw" && name !== "--ecb-ch") {
      el.style.removeProperty(name);
    }
  }
  for (const [name, value] of Object.entries(vars)) {
    el.style.setProperty(name, value);
  }
}

function applyInlineStyle(el: HTMLElement, style: Record<string, string | number | undefined>): void {
  for (const [prop, value] of Object.entries(style)) {
    if (value == null) continue;
    // Support CSS custom properties and normal properties.
    if (prop.startsWith("--")) {
      el.style.setProperty(prop, String(value));
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (el.style as any)[prop] = String(value);
    }
  }
}

function renderMessageContent(container: HTMLElement, message: string): void {
  container.replaceChildren();
  // Render as plain text, preserving newlines without using innerHTML.
  const parts = message.split("\n");
  parts.forEach((part, i) => {
    container.appendChild(document.createTextNode(part));
    if (i < parts.length - 1) {
      container.appendChild(document.createElement("br"));
    }
  });
}

export function createDecorationLayer(
  decorations: BubbleDecoration[],
  layer: DecorationLayer,
): HTMLDivElement | null {
  if (decorations.length === 0) return null;

  const layerEl = document.createElement("div");
  layerEl.className = [
    "ecb-ext-decorationLayer",
    layer === "behind" ? "ecb-ext-decorationLayerBehind" : "ecb-ext-decorationLayerFront",
  ].join(" ");
  layerEl.setAttribute("aria-hidden", "true");

  decorations.forEach((decoration, index) => {
    const img = document.createElement("img");
    img.className = ["ecb-ext-decoration", decoration.className].filter(Boolean).join(" ");
    img.src = decoration.src;
    if (decoration.srcDark) {
      img.dataset.ecbSrcLight = decoration.src;
      img.dataset.ecbSrcDark = decoration.srcDark;
    }
    img.alt = decoration.alt ?? "";
    img.draggable = false;
    img.setAttribute("data-ecb-decoration-index", String(index));
    applyInlineStyle(img, resolveDecorationStyle(decoration) as Record<string, string | number | undefined>);
    layerEl.appendChild(img);
  });

  return layerEl;
}

export function createSunnyFuzzFilter(id: string): SVGSVGElement {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.style.position = "absolute";

  const defs = document.createElementNS(svgNS, "defs");
  const filter = document.createElementNS(svgNS, "filter");
  filter.setAttribute("id", id);
  filter.setAttribute("x", "-10%");
  filter.setAttribute("y", "-10%");
  filter.setAttribute("width", "120%");
  filter.setAttribute("height", "120%");

  const turbulence = document.createElementNS(svgNS, "feTurbulence");
  turbulence.setAttribute("type", "fractalNoise");
  turbulence.setAttribute("baseFrequency", "0.85");
  turbulence.setAttribute("numOctaves", "2");
  turbulence.setAttribute("result", "noise");

  const displacement = document.createElementNS(svgNS, "feDisplacementMap");
  displacement.setAttribute("in", "SourceGraphic");
  displacement.setAttribute("in2", "noise");
  displacement.setAttribute("scale", "1.4");
  displacement.setAttribute("xChannelSelector", "R");
  displacement.setAttribute("yChannelSelector", "G");

  filter.append(turbulence, displacement);
  defs.appendChild(filter);
  svg.appendChild(defs);
  return svg;
}

let fuzzCounter = 0;
export function nextFuzzId(): string {
  fuzzCounter += 1;
  return `ecb-sunny-fuzz-${fuzzCounter}`;
}

/**
 * Resolve decoration layers exactly as the library does:
 * negative/default-below-one z-index goes behind, everything else in front.
 * Outgoing decorations pass through the shared mirrorDecorations() utility.
 */
export function resolveDecorationLayers(
  style: BubbleStyle,
  side: BubbleSide,
): Record<DecorationLayer, BubbleDecoration[]> {
  const decos = side === "outgoing" ? mirrorDecorations(style.decorations) : style.decorations;
  return {
    behind: decos.filter((d) => (d.zIndex ?? 2) < 1),
    front: decos.filter((d) => (d.zIndex ?? 2) >= 1),
  };
}

/**
 * Render a chat bubble as plain DOM.
 *
 * The structure and class names match the migrated extension CSS:
 *   .ecb-ext-root > .ecb-ext-frame > .ecb-ext-surface > (behind layer, .ecb-ext-content, front layer)
 *
 * Decorations, mirroring, CSS variables, and measured --ecb-cw/--ecb-ch are
 * applied the same way as the original React component.
 */
export function renderBubble(options: RenderBubbleOptions): RenderedBubble {
  let currentStyle = options.style;
  let currentSide: BubbleSide = options.side ?? "incoming";
  let currentAnimated = options.animated ?? currentStyle.animated ?? false;
  const fuzzId = nextFuzzId();

  const root = document.createElement("div");
  root.className = ["ecb-ext-root", options.className].filter(Boolean).join(" ");

  const frame = document.createElement("div");
  frame.className = "ecb-ext-frame";

  const surface = document.createElement("div");
  surface.className = "ecb-ext-surface";

  const content = document.createElement("div");
  content.className = "ecb-ext-content";

  let sunnyFilter: SVGSVGElement | null = null;
  let stopBackgroundObserver: (() => void) | null = null;

  const syncBackgroundTone = () => {
    if (!root.isConnected) return;
    syncAdaptiveDecorations(surface, root);
    if (!stopBackgroundObserver) {
      stopBackgroundObserver = observeBackgroundTone(root, syncBackgroundTone);
    }
  };

  frame.appendChild(surface);
  root.appendChild(frame);

  function syncStructure(): void {
    const shape = currentStyle.shape ?? "default";
    const isSunny = shape === "sunny";

    root.dataset.ecbVariant = currentStyle.id;
    root.dataset.ecbShape = shape;
    root.dataset.ecbSide = currentSide;
    root.dataset.ecbAnimated = currentAnimated ? "true" : "false";
    // Keep className stable except base+custom.
    root.className = ["ecb-ext-root", options.className].filter(Boolean).join(" ");

    applyCssVars(root, surfaceToCssVars(currentStyle.bubble));

    // Sunny fuzz filter (matches original React implementation).
    if (isSunny) {
      if (!sunnyFilter) {
        sunnyFilter = createSunnyFuzzFilter(fuzzId);
        root.insertBefore(sunnyFilter, frame);
      }
      // Set the CSS variable reference on the surface.
      surface.style.setProperty("--ecb-sunny-fuzz", `url(#${fuzzId})`);
    } else {
      if (sunnyFilter) {
        sunnyFilter.remove();
        sunnyFilter = null;
      }
      surface.style.removeProperty("--ecb-sunny-fuzz");
    }

    // Decorations (mirrored for outgoing).
    const { behind, front } = resolveDecorationLayers(currentStyle, currentSide);

    // Rebuild surface children: behind layer, content, front layer.
    surface.replaceChildren();
    const behindLayer = createDecorationLayer(behind, "behind");
    const frontLayer = createDecorationLayer(front, "front");
    if (behindLayer) surface.appendChild(behindLayer);
    surface.appendChild(content);
    if (frontLayer) surface.appendChild(frontLayer);
    syncBackgroundTone();
  }

  // Initial content + structure.
  renderMessageContent(content, options.message);
  syncStructure();

  // Measure surface size -> --ecb-cw/--ecb-ch (drives decoration/inset scaling).
  const applySize = () => {
    const w = Math.max(0, surface.offsetWidth);
    const h = Math.max(0, surface.offsetHeight);
    root.style.setProperty("--ecb-cw", `${w}px`);
    root.style.setProperty("--ecb-ch", `${h}px`);
    syncBackgroundTone();
  };
  // Initial measure; will be corrected after layout/paint as well.
  applySize();

  let ro: ResizeObserver | null = null;
  if (typeof ResizeObserver !== "undefined") {
    // Applying a size can resize the surface again, so wait for the next frame
    // instead of looping inside the observer.
    let queued = false;
    ro = new ResizeObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (root.isConnected) applySize();
      });
    });
    ro.observe(surface);
  }
  // Also measure on next frame in case fonts/images affect layout.
  requestAnimationFrame(applySize);

  return {
    root,
    setMessage(message: string) {
      renderMessageContent(content, message);
      // Size will update via ResizeObserver / layout.
    },
    setSide(side: BubbleSide) {
      if (side === currentSide) return;
      currentSide = side;
      syncStructure();
      requestAnimationFrame(applySize);
    },
    setStyle(style: BubbleStyle) {
      currentStyle = style;
      currentAnimated = options.animated ?? currentStyle.animated ?? false;
      syncStructure();
      requestAnimationFrame(applySize);
    },
    getDecorationLayers() {
      return resolveDecorationLayers(currentStyle, currentSide);
    },
    destroy() {
      ro?.disconnect();
      ro = null;
      stopBackgroundObserver?.();
      stopBackgroundObserver = null;
      root.remove();
    },
  };
}
