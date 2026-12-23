interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** Backgrounds below this luminance are treated as dark for adaptive artwork. */
const DARK_BACKGROUND_LUMINANCE = 0.4;

const THEME_ATTRIBUTES = [
  "class",
  "style",
  "data-theme",
  "data-mode",
  "data-color-mode",
  "data-theme-mode",
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function parseColor(value: string): Rgba | null {
  const trimmed = value.trim();
  const rgb = /^rgba?\((.+)\)$/i.exec(trimmed);
  if (rgb) {
    const parts = rgb[1]!.split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const channel = (token: string) =>
      token.endsWith("%") ? (parseFloat(token) / 100) * 255 : parseFloat(token);
    const alphaToken = parts[3];
    const alpha =
      alphaToken == null
        ? 1
        : alphaToken.endsWith("%")
          ? parseFloat(alphaToken) / 100
          : parseFloat(alphaToken);
    const r = channel(parts[0]!);
    const g = channel(parts[1]!);
    const b = channel(parts[2]!);
    if (![r, g, b, alpha].every(Number.isFinite)) return null;
    return {
      r: clamp(r, 0, 255),
      g: clamp(g, 0, 255),
      b: clamp(b, 0, 255),
      a: clamp(alpha, 0, 1),
    };
  }

  const srgb = /^color\(srgb\s+(.+)\)$/i.exec(trimmed);
  if (srgb) {
    const parts = srgb[1]!.split(/[\s/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const channel = (token: string) =>
      token.endsWith("%") ? parseFloat(token) / 100 : parseFloat(token);
    const alphaToken = parts[3];
    const alpha =
      alphaToken == null
        ? 1
        : alphaToken.endsWith("%")
          ? parseFloat(alphaToken) / 100
          : parseFloat(alphaToken);
    const r = channel(parts[0]!) * 255;
    const g = channel(parts[1]!) * 255;
    const b = channel(parts[2]!) * 255;
    if (![r, g, b, alpha].every(Number.isFinite)) return null;
    return {
      r: clamp(r, 0, 255),
      g: clamp(g, 0, 255),
      b: clamp(b, 0, 255),
      a: clamp(alpha, 0, 1),
    };
  }

  return null;
}

/** Composite the ancestor background colors behind an element. */
function effectiveBackground(element: Element): Rgba {
  const layers: Rgba[] = [];
  let node: Node | null = element;
  while (node) {
    if (typeof ShadowRoot !== "undefined" && node instanceof ShadowRoot) {
      node = node.host;
      continue;
    }
    if (node instanceof Element) {
      const color = parseColor(getComputedStyle(node).backgroundColor);
      if (color && color.a > 0.001) layers.push(color);
    }
    node = node.parentNode;
  }

  // Paint outer layers first over the browser's default white canvas.
  let r = 255;
  let g = 255;
  let b = 255;
  for (let i = layers.length - 1; i >= 0; i -= 1) {
    const layer = layers[i]!;
    r = layer.r * layer.a + r * (1 - layer.a);
    g = layer.g * layer.a + g * (1 - layer.a);
    b = layer.b * layer.a + b * (1 - layer.a);
  }
  return { r, g, b, a: 1 };
}

function linearChannel(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(color: Rgba): number {
  return (
    0.2126 * linearChannel(color.r) +
    0.7152 * linearChannel(color.g) +
    0.0722 * linearChannel(color.b)
  );
}

function isWhite(color: Rgba): boolean {
  const spread = Math.max(color.r, color.g, color.b) - Math.min(color.r, color.g, color.b);
  return color.a > 0.5 && Math.min(color.r, color.g, color.b) >= 250 && spread <= 8;
}

export type BackgroundTone = "light" | "dark";

/** Determine whether the effective background behind an element is dark. */
export function backgroundToneOf(element: Element): BackgroundTone {
  if (!element.isConnected) return "light";
  const luminance = relativeLuminance(effectiveBackground(element));
  return luminance < DARK_BACKGROUND_LUMINANCE ? "dark" : "light";
}

/**
 * Determine whether the dominant rendered message text is white.
 *
 * The host page can override the theme's foreground color on the message
 * subtree. Inspect the elements that actually own text nodes rather than only
 * the bubble host, and weight by character count so a small white code/link
 * fragment does not turn the whole bubble gray.
 */
export function messageTextIsWhite(container: Element, exclude?: Element): boolean {
  const doc = container.ownerDocument;
  if (!doc) return false;

  const walker = doc.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let totalChars = 0;
  let whiteChars = 0;

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue ?? "";
    if (!/\S/.test(text)) continue;
    const parent = node.parentElement;
    if (!parent || (exclude && (parent === exclude || exclude.contains(parent)))) continue;

    const cs = getComputedStyle(parent);
    if (cs.display === "none" || cs.visibility === "hidden" || cs.visibility === "collapse") {
      continue;
    }
    const color = parseColor(cs.color);
    if (!color) continue;

    const chars = text.replace(/\s+/g, "").length;
    totalChars += chars;
    if (isWhite(color)) whiteChars += chars;
  }

  if (totalChars === 0) {
    const color = parseColor(getComputedStyle(container).color);
    return color != null && isWhite(color);
  }
  return whiteChars * 2 >= totalChars;
}

/**
 * Apply light/dark artwork sources to decorations that carry `srcDark`.
 * `anchor` is the bubble root whose ancestor chain paints the backdrop.
 */
export function syncAdaptiveDecorations(scope: ParentNode, anchor: Element): void {
  const dark = backgroundToneOf(anchor) === "dark";
  scope
    .querySelectorAll<HTMLImageElement>("img[data-ecb-src-light][data-ecb-src-dark]")
    .forEach((img) => {
      const next = dark ? img.dataset.ecbSrcDark : img.dataset.ecbSrcLight;
      if (next && img.getAttribute("src") !== next) img.setAttribute("src", next);
    });
}

/** Re-check adaptive artwork when OS or site theme attributes change. */
export function observeBackgroundTone(anchor: Element, onChange: () => void): () => void {
  let disposed = false;
  const notify = () => {
    if (!disposed) onChange();
  };

  const media =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;
  media?.addEventListener("change", notify);

  let observer: MutationObserver | null = null;
  if (typeof MutationObserver !== "undefined" && typeof document !== "undefined") {
    observer = new MutationObserver(notify);
    const options: MutationObserverInit = {
      attributes: true,
      attributeFilter: THEME_ATTRIBUTES,
    };
    const targets = new Set<Element>();
    if (document.documentElement) targets.add(document.documentElement);
    if (document.body) targets.add(document.body);

    let node: Node | null = anchor;
    while (node) {
      if (typeof ShadowRoot !== "undefined" && node instanceof ShadowRoot) {
        node = node.host;
        continue;
      }
      if (node instanceof Element && node !== anchor) {
        const color = parseColor(getComputedStyle(node).backgroundColor);
        if (color && color.a > 0.001) targets.add(node);
      }
      node = node.parentNode;
    }
    for (const target of targets) observer.observe(target, options);
  }

  return () => {
    disposed = true;
    media?.removeEventListener("change", notify);
    observer?.disconnect();
  };
}
