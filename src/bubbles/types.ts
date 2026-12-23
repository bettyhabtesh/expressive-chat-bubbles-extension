/** Named edge / corner anchors for decorations. */
export type DecorationAnchor =
  | "top"
  | "bottom"
  | "left"
  | "right"
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "center";

/** Message alignment presentation (not chat identity). */
export type BubbleSide = "incoming" | "outgoing";

/**
 * A single decorative image element placed relative to the bubble surface.
 * Positioning is data-driven — any number of decorations at any location.
 */
export interface BubbleDecoration {
  /** Image URL or imported asset URL */
  src: string;
  /** Optional alternate artwork used when the bubble sits on a dark background */
  srcDark?: string;
  /** Accessible alternative text; empty string for purely decorative images */
  alt?: string;
  /** Named anchor; ignored when `left`/`top`/`right`/`bottom` are provided */
  anchor?: DecorationAnchor;
  /** Offset from the resolved anchor, in pixels (positive moves inward). */
  x?: number;
  y?: number;
  /** Horizontal offset from anchor (added to x). Useful for editor controls. */
  offsetX?: number;
  /** Vertical offset from anchor (added to y). Useful for editor controls. */
  offsetY?: number;
  /** Uniform spacing from the anchored edge(s), in px. */
  padding?: number;
  /** Per-side spacing from anchored edges, in px (overrides `padding` per side). */
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  /** Absolute CSS `left` — enables free positioning */
  left?: string | number;
  /** Absolute CSS `top` */
  top?: string | number;
  /** Absolute CSS `right` */
  right?: string | number;
  /** Absolute CSS `bottom` */
  bottom?: string | number;
  /** Width in px (or CSS length string). Numeric values are the design/max size. */
  width?: number | string;
  /** Height in px (or CSS length string) */
  height?: number | string;
  /**
   * Preferred width as a fraction of the bubble's inline size (`--ecb-cw`).
   * Combined with `sizeMin` / `sizeMax` (or numeric `width` as max).
   */
  size?: number;
  /** Minimum decoration width in px */
  sizeMin?: number;
  /** Maximum decoration width in px */
  sizeMax?: number;
  /** Rotation in degrees */
  rotate?: number;
  /** Uniform scale factor */
  scale?: number;
  /** Opacity 0–1 */
  opacity?: number;
  /** Stacking order relative to the content surface (negative = behind) */
  zIndex?: number;
  /** Flip horizontally */
  flipX?: boolean;
  /** Flip vertically */
  flipY?: boolean;
  /**
   * Flip this decoration's artwork when its position is mirrored for outgoing
   * messages. Defaults to true; set false for faces/artwork that must stay
   * upright while the composition moves to the opposite side.
   */
  flipOnOutgoing?: boolean;
  /**
   * Mirror this decoration's position (and rotation) for outgoing messages.
   * Defaults to true; set false for paired artwork that must stay on its
   * intended side, such as a left hand and a right hand.
   */
  mirrorOnOutgoing?: boolean;
  /** Extra class name for advanced styling */
  className?: string;
  /** Pointer-events passthrough (default true / none) */
  interactive?: boolean;
}

/** Shape identifiers for built-in and custom renderers. */
export type BubbleShapeId =
  | "default"
  | "chombe"
  | "bubu"
  | "sunny"
  | "pox"
  | "drama-queen"
  | "mimi-shy"
  | "glam-diva"
  | "fro"
  | "mario"
  | (string & {});

export interface BubbleSurfaceStyle {
  background?: string;
  color?: string;
  border?: string;
  borderWidth?: string | number;
  borderColor?: string;
  borderStyle?: string;
  borderRadius?: string;
  padding?: string;
  boxShadow?: string;
  fontFamily?: string;
  fontSize?: string | number;
  fontWeight?: string | number;
  lineHeight?: string | number;
  letterSpacing?: string | number;
  maxWidth?: string | number;
  minWidth?: string | number;
  minHeight?: string | number;
  /** Optional CSS background-image (in addition to or instead of solid/gradient background) */
  backgroundImage?: string;
  backgroundSize?: string;
  backgroundPosition?: string;
  backgroundRepeat?: string;
}

export interface BubbleStyle {
  id: string;
  name: string;
  /** Shape renderer key — maps to a CSS module / shape treatment */
  shape?: BubbleShapeId;
  bubble: BubbleSurfaceStyle;
  decorations: BubbleDecoration[];
  /** Extra CSS class applied to the root for shape-specific effects */
  className?: string;
  /** Prefer animation when motion is allowed */
  animated?: boolean;
}
