import type { BubbleStyle } from "../types";
import bubu from "@/assets/characters/bubu.png";
import bubuLeg from "@/assets/characters/labubu-left-leg.png";

/**
 * Bubu — quirky character peeking over a dark olive bubble.
 * Head keeps a recognizability floor; paw/leg details scale faster.
 */
export const bubuStyle: BubbleStyle = {
  id: "bubu",
  name: "Bubu",
  shape: "bubu",
  animated: true,
  bubble: {
    background: "#3e5146",
    color: "#ffffff",
    borderRadius: "26px",
    padding: "12px 18px",
    minWidth: 56,
    maxWidth: 300,
    fontWeight: 500,
    fontSize: 15,
  },
  decorations: [
    {
      src: bubu,
      alt: "",
      left: -10,
      top: -38,
      width: 48,
      size: 0.32,
      sizeMin: 28,
      sizeMax: 48,
      zIndex: 4,
    },
    {
      src: bubuLeg,
      alt: "",
      left: 35,
      top: -4,
      width: 16,
      size: 0.1,
      sizeMin: 8,
      sizeMax: 16,
      zIndex: 5,
      rotate: 28,
    },
    {
      src: bubuLeg,
      alt: "",
      left: -2,
      bottom: -8,
      width: 14,
      size: 0.085,
      sizeMin: 7,
      sizeMax: 14,
      zIndex: 0,
      rotate: 8,
    },
  ],
};
