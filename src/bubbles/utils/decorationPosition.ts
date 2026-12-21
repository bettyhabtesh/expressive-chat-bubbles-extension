import type { BubbleDecoration, DecorationAnchor } from "../types";
import {
  designWidthOf,
  resolveDecorationWidthExpr,
  scaleWithDecoration,
} from "./decorationSize";

/**
 * Framework-independent subset of CSS properties used by decoration rendering.
 * A record shape also allows CSS custom properties such as `--ecb-deco-w`.
 */
type CSSProperties = Record<string, string | number | undefined>;

function addPx(value: string, extraPx: number): string {
  if (!extraPx) return value;
  return `calc(${toCalcTerm(value)} + ${extraPx}px)`;
}

function anchorStyles(
  anchor: DecorationAnchor,
  x: string | number,
  y: string | number,
  pad: { top: number; right: number; bottom: number; left: number },
): CSSProperties {
  const xCss = typeof x === "number" ? `${x}px` : x;
  const yCss = typeof y === "number" ? `${y}px` : y;

  switch (anchor) {
    case "top":
      return {
        top: addPx(yCss, pad.top),
        left: "50%",
        transform: `translateX(-50%) translateX(${xCss})`,
      };
    case "bottom":
      return {
        bottom: addPx(negateCss(yCss), pad.bottom),
        left: "50%",
        transform: `translateX(-50%) translateX(${xCss})`,
      };
    case "left":
      return {
        left: addPx(xCss, pad.left),
        top: "50%",
        transform: `translateY(calc(-50% + ${toCalcTerm(yCss)}))`,
      };
    case "right":
      return {
        right: addPx(negateCss(xCss), pad.right),
        top: "50%",
        transform: `translateY(calc(-50% + ${toCalcTerm(yCss)}))`,
      };
    case "top-left":
      return { top: addPx(yCss, pad.top), left: addPx(xCss, pad.left) };
    case "top-right":
      return { top: addPx(yCss, pad.top), right: addPx(negateCss(xCss), pad.right) };
    case "bottom-left":
      return { bottom: addPx(negateCss(yCss), pad.bottom), left: addPx(xCss, pad.left) };
    case "bottom-right":
      return { bottom: addPx(negateCss(yCss), pad.bottom), right: addPx(negateCss(xCss), pad.right) };
    case "center":
      return {
        top: "50%",
        left: "50%",
        transform: `translate(-50%, -50%) translate(${xCss}, ${yCss})`,
      };
    default:
      return { top: addPx(yCss, pad.top), left: addPx(xCss, pad.left) };
  }
}

function resolveAnchorPadding(decoration: BubbleDecoration): { top: number; right: number; bottom: number; left: number } {
  const base = typeof decoration.padding === "number" ? decoration.padding : 0;
  return {
    top: typeof decoration.paddingTop === "number" ? decoration.paddingTop : base,
    right: typeof decoration.paddingRight === "number" ? decoration.paddingRight : base,
    bottom: typeof decoration.paddingBottom === "number" ? decoration.paddingBottom : base,
    left: typeof decoration.paddingLeft === "number" ? decoration.paddingLeft : base,
  };
}

function negateCss(value: string): string {
  if (value === "0" || value === "0px") return value;
  return `calc(-1 * ${toCalcTerm(value)})`;
}

function toCalcTerm(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith("calc(") && trimmed.endsWith(")")) {
    return trimmed.slice(5, -1);
  }
  return trimmed;
}

/**
 * Resolve absolute positioning for a decoration.
 * Free coordinates (`left`/`top`/`right`/`bottom`) take precedence over anchors.
 * Numeric sizes become container-relative clamps; pixel offsets track the live width.
 */
export function resolveDecorationStyle(decoration: BubbleDecoration): CSSProperties {
  const {
    left,
    top,
    right,
    bottom,
    anchor = "top-left",
    x = 0,
    y = 0,
    offsetX = 0,
    offsetY = 0,
    height,
    rotate = 0,
    scale = 1,
    opacity,
    zIndex = 2,
    flipX,
    flipY,
  } = decoration;

  const designWidth = designWidthOf(decoration);
  const widthExpr = resolveDecorationWidthExpr(decoration);
  const scaled = (value: number | string | undefined) =>
    scaleWithDecoration(value, designWidth);

  const hasFreeCoords =
    left != null || top != null || right != null || bottom != null;

  const pads = resolveAnchorPadding(decoration);
  const effectiveX = (typeof x === "number" ? x : 0) + offsetX;
  const effectiveY = (typeof y === "number" ? y : 0) + offsetY;

  const position: CSSProperties = hasFreeCoords
    ? {
        left: scaled(left),
        top: scaled(top),
        right: scaled(right),
        bottom: scaled(bottom),
      }
    : anchorStyles(anchor, scaled(effectiveX) ?? 0, scaled(effectiveY) ?? 0, pads);

  const transforms: string[] = [];
  if (typeof position.transform === "string") {
    transforms.push(position.transform);
  }
  if (flipX) transforms.push("scaleX(-1)");
  if (flipY) transforms.push("scaleY(-1)");
  if (scale !== 1) transforms.push(`scale(${scale})`);
  if (rotate !== 0) transforms.push(`rotate(${rotate}deg)`);

  return {
    position: "absolute",
    ...position,
    ...(widthExpr
      ? ({ ["--ecb-deco-w"]: widthExpr, width: "var(--ecb-deco-w)" } as CSSProperties)
      : {}),
    height: height != null ? scaleWithDecoration(height, designWidth) : "auto",
    opacity,
    zIndex,
    transform: transforms.length > 0 ? transforms.join(" ") : undefined,
    transformOrigin: "center center",
    pointerEvents: decoration.interactive ? "auto" : "none",
    userSelect: "none",
  };
}
