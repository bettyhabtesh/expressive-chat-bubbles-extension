import type { BubbleStyle } from "../types";
import dramaQueen from "@/assets/characters/drama-queen.png";

/**
 * Drama Queen — a cherry-coral heart-cloud the crying character leans over.
 * Her face stays upright in both directions; only the composition mirrors.
 */
export const dramaQueenStyle: BubbleStyle = {
  id: "drama-queen",
  name: "Drama Queen",
  shape: "drama-queen",
  // animated: true,
  bubble: {
    background: "#ef2d56",
    color: "#fff4d6",
    padding: "12px 16px 14px",
    minWidth: 196,
    maxWidth: 304,
    fontWeight: 700,
    fontSize: 15,
  },
  decorations: [
    {
      src: dramaQueen,
      alt: "",
      left: 10,
      top: -75,
      width: 150,
      size: 0.68,
      sizeMin: 104,
      sizeMax: 150,
      zIndex: 6,
      flipOnOutgoing: false,
      className: "ecb-dq-character",
    },
  ],
};
