import type { BubbleStyle } from "../types";
import chickFace from "@/assets/characters/chick-face.png";

/**
 * Sunny — cheerful chick: yellow pill body + fuzzy head capped on top.
 * Head width tracks the body, with a floor so tiny messages still read as a chick.
 */
export const sunnyStyle: BubbleStyle = {
  id: "sunny",
  name: "Sunny",
  shape: "sunny",
  animated: true,
  bubble: {
    background: "#ffce00",
    color: "#ffffff",
    borderRadius: "999px",
    padding: "12px 22px",
    minWidth: 56,
    maxWidth: 300,
    fontWeight: 600,
    fontSize: 15,
  },
  decorations: [
    {
      src: chickFace,
      alt: "",
      anchor: "top",
      x: 0,
      y: -36,
      width: 78,
      size: 0.5,
      sizeMin: 40,
      sizeMax: 88,
      zIndex: 4,
    },
  ],
};
