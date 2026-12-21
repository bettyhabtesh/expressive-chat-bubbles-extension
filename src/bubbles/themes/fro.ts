import type { BubbleStyle } from "../types";
import froHead from "@/assets/characters/fro-head.svg";

/**
 * Fro — a warm little Duck head peeking over a soft cream bubble.
 * Only the supplied head is used: the rounded bubble hides the rest of the
 * body, so no invented limbs or duplicate artwork are needed.
 */
export const froStyle: BubbleStyle = {
  id: "fro",
  name: "Fro",
  shape: "fro",
  // animated: true,
  bubble: {
    background: "#ffe9c7",
    color: "#4a2a16",
    borderWidth: "2px",
    padding: "14px 18px 16px",
    minWidth: 208,
    maxWidth: 300,
    fontWeight: 600,
    fontSize: 15,
  },
  decorations: [
    {
      src: froHead,
      alt: "",
      anchor: "top",
      x: 0,
      y: -120,
      width: 132,
      size: 0.6,
      sizeMin: 108,
      sizeMax: 108,
      zIndex: 0,
      flipOnOutgoing: false,
      className: "ecb-fro-character",
    },
  ],
};
