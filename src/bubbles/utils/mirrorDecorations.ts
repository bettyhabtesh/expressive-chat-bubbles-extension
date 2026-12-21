import type { BubbleDecoration, DecorationAnchor } from "../types";

const ANCHOR_MIRROR: Record<DecorationAnchor, DecorationAnchor> = {
  top: "top",
  bottom: "bottom",
  left: "right",
  right: "left",
  "top-left": "top-right",
  "top-right": "top-left",
  "bottom-left": "bottom-right",
  "bottom-right": "bottom-left",
  center: "center",
};

/**
 * Mirror decorations horizontally for outgoing presentation.
 */
export function mirrorDecorations(decorations: BubbleDecoration[]): BubbleDecoration[] {
  return decorations.map((d) => {
    const mirrored: BubbleDecoration = { ...d };

    // Faces and hands can move to the opposite corner without being flipped.
    if (d.flipOnOutgoing !== false) {
      mirrored.flipX = !d.flipX;
    }

    // Paired decorations (for example Mario's hands) keep their own side.
    if (d.mirrorOnOutgoing !== false) {
      if (d.anchor) {
        mirrored.anchor = ANCHOR_MIRROR[d.anchor];
        if (typeof d.x === "number") {
          mirrored.x = -d.x;
        }
      }

      if (d.left != null) {
        mirrored.right = d.left;
        delete mirrored.left;
      } else if (d.right != null) {
        mirrored.left = d.right;
        delete mirrored.right;
      }

      if (typeof d.rotate === "number") {
        mirrored.rotate = -d.rotate;
      }
    }

    return mirrored;
  });
}
