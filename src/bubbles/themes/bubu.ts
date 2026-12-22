import type { BubbleStyle } from "../types";
import { u } from "../utils/unit";
import bubu from "@/assets/characters/bubu.png";
import bubuLeg from "@/assets/characters/labubu-left-leg.png";

/**
 * Bubu — quirky character peeking over a dark olive bubble.
 * All parts are sized in character units so they stay in proportion.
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
      left: u(-10),
      top: u(-36),
      width: u(42),
      zIndex: 4,
      className: "ecb-idle-bob ecb-pivot-bottom",
    },
    {
      src: bubuLeg,
      alt: "",
      left: u(30),
      top: u(-9),
      width: u(12),
      rotate: 28,
      zIndex: 5,
    },
    {
      src: bubuLeg,
      alt: "",
      left: u(22),
      bottom: u(-10),
      width: u(12),
      rotate: 8,
      zIndex: 0,
    },
  ],
};
