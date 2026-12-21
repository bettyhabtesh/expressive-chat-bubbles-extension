import type { BubbleDecoration } from "../types";

/** Bubble inline-size at which numeric `width` values match their design size. */
export const DECORATION_REFERENCE_WIDTH = 160;

/**
 * Build a container-relative CSS width.
 * Numeric `width` is treated as the design/max size; `size` is a fraction of `--ecb-cw`.
 */
export function resolveDecorationWidthExpr(
  decoration: Pick<BubbleDecoration, "width" | "size" | "sizeMin" | "sizeMax">,
): string | undefined {
  const { width, size, sizeMin, sizeMax } = decoration;

  if (typeof width === "string" && size == null && sizeMin == null && sizeMax == null) {
    return width;
  }

  if (width == null && size == null) {
    return undefined;
  }

  const max = sizeMax ?? (typeof width === "number" ? width : undefined);
  const fraction =
    size ?? (typeof width === "number" ? width / DECORATION_REFERENCE_WIDTH : 0.25);
  const min =
    sizeMin ??
    (typeof max === "number" ? Math.max(8, Math.round(max * 0.55)) : 8);
  const preferred = `calc(var(--ecb-cw, ${DECORATION_REFERENCE_WIDTH}px) * ${fraction})`;

  if (max != null) {
    return `clamp(${min}px, ${preferred}, ${typeof max === "number" ? `${max}px` : max})`;
  }

  return `max(${min}px, ${preferred})`;
}

/** Convert a design-size pixel offset so it tracks the live decoration width. */
export function scaleWithDecoration(
  value: number | string | undefined,
  designWidth: number | undefined,
): string | number | undefined {
  if (value == null) return undefined;
  if (typeof value === "string") return value;
  if (!designWidth) return `${value}px`;
  const ratio = value / designWidth;
  const formatted = Number.isInteger(ratio) ? String(ratio) : ratio.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  return `calc(var(--ecb-deco-w) * ${formatted})`;
}

export function designWidthOf(
  decoration: Pick<BubbleDecoration, "width" | "sizeMax">,
): number | undefined {
  if (typeof decoration.sizeMax === "number") return decoration.sizeMax;
  if (typeof decoration.width === "number") return decoration.width;
  return undefined;
}
