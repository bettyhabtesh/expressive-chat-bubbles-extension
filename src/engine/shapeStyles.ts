import chombeCss from "@/src/bubbles/styles/shapes/chombe.css?inline";
import bubuCss from "@/src/bubbles/styles/shapes/bubu.css?inline";
import sunnyCss from "@/src/bubbles/styles/shapes/sunny.css?inline";
import poxCss from "@/src/bubbles/styles/shapes/pox.css?inline";
import dramaQueenCss from "@/src/bubbles/styles/shapes/drama-queen.css?inline";
import mimiShyCss from "@/src/bubbles/styles/shapes/mimi-shy.css?inline";
import glamDivaCss from "@/src/bubbles/styles/shapes/glam-diva.css?inline";
import froCss from "@/src/bubbles/styles/shapes/fro.css?inline";
import marioCss from "@/src/bubbles/styles/shapes/mario.css?inline";

const SHAPE_CSS: Record<string, string> = {
  chombe: chombeCss,
  bubu: bubuCss,
  sunny: sunnyCss,
  pox: poxCss,
  "drama-queen": dramaQueenCss,
  "mimi-shy": mimiShyCss,
  "glam-diva": glamDivaCss,
  fro: froCss,
  mario: marioCss,
};

/**
 * Scope a stylesheet to a root shape selector.
 *
 * The migrated shape CSS uses the same global class names in every file. The
 * original library used CSS modules, so shape rules only applied to the
 * matching bubble. This adds that missing scope by prefixing selectors; the
 * declarations, pseudo-elements, z-index rules, keyframes, and media queries
 * are preserved verbatim.
 */
function scopeSelectorList(selector: string, root: string): string {
  return selector
    .split(",")
    .map((part) => {
      const trimmed = part.trim();
      if (!trimmed) return trimmed;
      if (trimmed.startsWith(root)) return trimmed;
      // Some shape rules already start from .ecb-ext-root (for outgoing
      // overrides/animations). Qualify that root with the shape attribute
      // instead of nesting a second root inside it.
      if (trimmed.startsWith(".ecb-ext-root")) {
        return trimmed.replace(/^\.ecb-ext-root/, root);
      }
      return `${root} ${trimmed}`;
    })
    .join(", ");
}

function scopeCssToShape(css: string, shape: string): string {
  const root = `.ecb-ext-root[data-ecb-shape="${shape}"]`;

  // Strip comments so comment text cannot confuse the selector splitter.
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");

  // Preserve at-rules (@keyframes, @media) and only scope the declarations they contain.
  return clean.replace(/([^{}]+)\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g, (match, rawSelector: string, body: string) => {
    const selector = rawSelector.trim();

    if (selector.startsWith("@keyframes")) {
      return `${selector}{${body}}`;
    }

    if (selector.startsWith("@media")) {
      // Body contains nested rule blocks; scope every selector in each comma list.
      const scopedBody = body.replace(/([^{}]+)\{([^{}]*)\}/g, (_nested, rawNestedSelector: string, nestedBody: string) => {
        return `${scopeSelectorList(rawNestedSelector.trim(), root)}{${nestedBody}}`;
      });
      return `${selector}{${scopedBody}}`;
    }

    return `${scopeSelectorList(selector, root)}{${body}}`;
  });
}

/** All nine shape CSS files, scoped by `data-ecb-shape` and ready for injection. */
export function getShapeScopedCss(): string {
  return Object.entries(SHAPE_CSS)
    .map(([shape, css]) => scopeCssToShape(css, shape))
    .join("\n\n");
}

let injected = false;

/** Inject shape-scoped CSS once into the preview document. */
export function installShapeStyles(container: Document | ShadowRoot = document): void {
  if (container === document) {
    if (injected) return;
    injected = true;
  }

  const style = document.createElement("style");
  style.id = "ecb-preview-scoped-shapes";
  style.textContent = getShapeScopedCss();
  (container instanceof Document ? container.head : container).appendChild(style);
}
