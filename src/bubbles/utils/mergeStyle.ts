import type { BubbleDecoration, BubbleStyle, BubbleSurfaceStyle } from "../types";
import { parsePadding } from "./parsePadding";

export function mergeSurface(
  base: BubbleSurfaceStyle = {},
  override: BubbleSurfaceStyle = {},
): BubbleSurfaceStyle {
  return { ...base, ...override };
}

export function mergeDecorations(
  base: BubbleDecoration[],
  extra: BubbleDecoration[] | undefined,
  replace: boolean | undefined,
): BubbleDecoration[] {
  if (!extra || extra.length === 0) {
    return base;
  }
  if (replace) {
    return extra;
  }
  return [...base, ...extra];
}

export function mergeBubbleStyle(
  base: BubbleStyle,
  partial?: Partial<BubbleStyle>,
): BubbleStyle {
  if (!partial) {
    return base;
  }

  return {
    ...base,
    ...partial,
    id: partial.id ?? base.id,
    name: partial.name ?? base.name,
    shape: partial.shape ?? base.shape,
    className: partial.className ?? base.className,
    animated: partial.animated ?? base.animated,
    bubble: mergeSurface(base.bubble, partial.bubble),
    decorations: partial.decorations ?? base.decorations,
  };
}

export function surfaceToCssVars(surface: BubbleSurfaceStyle): Record<string, string> {
  const vars: Record<string, string> = {};
  if (surface.background) vars["--ecb-bg"] = surface.background;
  if (surface.color) vars["--ecb-color"] = surface.color;
  if (surface.border) vars["--ecb-border"] = surface.border;
  if (surface.borderWidth != null) vars["--ecb-border-width"] = String(surface.borderWidth);
  if (surface.borderColor) vars["--ecb-border-color"] = surface.borderColor;
  if (surface.borderStyle) vars["--ecb-border-style"] = surface.borderStyle;
  if (surface.borderRadius) vars["--ecb-radius"] = surface.borderRadius;

  const pads = parsePadding(surface.padding);
  vars["--ecb-pad-top"] = pads.top;
  vars["--ecb-pad-right"] = pads.right;
  vars["--ecb-pad-bottom"] = pads.bottom;
  vars["--ecb-pad-left"] = pads.left;

  if (surface.boxShadow) vars["--ecb-shadow"] = surface.boxShadow;
  if (surface.fontFamily) vars["--ecb-font"] = surface.fontFamily;
  if (surface.fontSize != null) {
    vars["--ecb-font-size"] =
      typeof surface.fontSize === "number" ? `${surface.fontSize}px` : surface.fontSize;
  }
  if (surface.fontWeight != null) vars["--ecb-font-weight"] = String(surface.fontWeight);
  if (surface.lineHeight != null) vars["--ecb-line-height"] = String(surface.lineHeight);
  if (surface.letterSpacing != null) {
    vars["--ecb-letter-spacing"] =
      typeof surface.letterSpacing === "number"
        ? `${surface.letterSpacing}px`
        : surface.letterSpacing;
  }
  if (surface.maxWidth != null) {
    vars["--ecb-max-width"] =
      typeof surface.maxWidth === "number" ? `${surface.maxWidth}px` : surface.maxWidth;
  }
  if (surface.minWidth != null) {
    vars["--ecb-min-width"] =
      typeof surface.minWidth === "number" ? `${surface.minWidth}px` : surface.minWidth;
  }
  if (surface.minHeight != null) {
    vars["--ecb-min-height"] =
      typeof surface.minHeight === "number" ? `${surface.minHeight}px` : surface.minHeight;
  }
  if (surface.backgroundImage) vars["--ecb-bg-image"] = surface.backgroundImage;
  if (surface.backgroundSize) vars["--ecb-bg-size"] = surface.backgroundSize;
  if (surface.backgroundPosition) vars["--ecb-bg-position"] = surface.backgroundPosition;
  if (surface.backgroundRepeat) vars["--ecb-bg-repeat"] = surface.backgroundRepeat;
  return vars;
}

export function toCssLength(value: number | string | undefined): string | undefined {
  if (value == null) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}
