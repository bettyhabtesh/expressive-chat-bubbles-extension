import type { BubbleStyle } from "../types";
import glamDiva from "@/assets/characters/glam-diva.png";

/**
 * Glam Diva — a jewel-toned plum bubble with gold couture trim, framed by
 * the diva leaning over its top edge. Her crown, wink and nails stay upright.
 */
export const glamDivaStyle: BubbleStyle = {
  id: "glam-diva",
  name: "Glam Diva",
  shape: "glam-diva",
  // animated: true,
  bubble: {
    background: "#47113a",
    color: "#fff6e2",
    padding: "14px 16px 16px",
    minWidth: 196,
    maxWidth: 320,
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontWeight: 600,
    fontSize: 15,
    letterSpacing: 0.2,
  },
  decorations: [
    {
      src: glamDiva,
      alt: "",
      anchor: "top",
      x: 0,
      y: -130,
      width: 152,
      size: 0.68,
      sizeMin: 106,
      sizeMax: 152,
      zIndex: 6,
      flipOnOutgoing: false,
      className: "ecb-gd-character",
    },
  ],
};
