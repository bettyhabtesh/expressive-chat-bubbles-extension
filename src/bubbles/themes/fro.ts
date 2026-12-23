import type { BubbleStyle } from "../types";
import { u } from "../utils/unit";
import froHead from "@/assets/characters/fro-head.svg";
import froHeadDark from "@/assets/characters/fro-head-dark.svg";

/**
 * Fro — a warm little Duck head peeking over a soft cream bubble.
 * Only the supplied head is used: the rounded bubble hides the rest of the
 * body, so no invented limbs or duplicate artwork are needed.
 */
export const froStyle: BubbleStyle = {
  id: "fro",
  name: "Fro",
  shape: "fro",
  animated: true,
  bubble: {
    background: "#ffe9c7",
    color: "#4a2a16",
    borderWidth: "2px",
    padding: "14px 18px 16px",
    minWidth: 150,
    maxWidth: 300,
    fontWeight: 600,
    fontSize: 15,
  },
  decorations: [
    {
      src: froHead,
      srcDark: froHeadDark,
      alt: "",
      left: `calc(50% - ${u(42)})`,
      top: u(-77),
      width: u(84),
      zIndex: 0,
      flipOnOutgoing: false,
      className: "ecb-idle-bob ecb-pivot-bottom",
    },
  ],
};
