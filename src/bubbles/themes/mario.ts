import type { BubbleStyle } from "../types";
import marioHead from "@/assets/characters/mario-head.svg";
import marioLeftHand from "@/assets/characters/mario-left-hand.svg";
import marioRightHand from "@/assets/characters/mario-right-hand.svg";

/**
 * Mario — a sky-blue bubble held by the supplied head and two hands.
 * The assets stay separate so each one can be positioned independently and
 * the left hand always stays on the left (the right hand always on the right).
 */
export const marioStyle: BubbleStyle = {
  id: "mario",
  name: "Mario",
  shape: "mario",
  // animated: true,
  bubble: {
    background: "#FFDBB4",
    color: "#173a52",
    padding: "14px 18px 16px",
    minWidth: 168,
    maxWidth: 306,
    fontWeight: 600,
    fontSize: 15,
  },
  decorations: [
    {
      src: marioHead,
      alt: "",
      anchor: "top",
      x: 0,
      y: -55,
      width: 150,
      size: 0.64,
      sizeMin: 90,
      sizeMax: 100,
      zIndex: 0,
      flipOnOutgoing: false,
      className: "ecb-mario-head",
    },
    {
      src: marioRightHand,
      alt: "",
      left: -60,
      top: 32,
      width: 64,
      size: 0.28,
      sizeMin: 48,
      sizeMax: 64,
      rotate: -4,
      zIndex: 3,
      flipOnOutgoing: false,
      mirrorOnOutgoing: false,
      className: "ecb-mario-hand ecb-mario-hand-left",
    },
    {
      src: marioLeftHand,
      alt: "",
      right: -60,
      top: 32,
      width: 64,
      size: 0.28,
      sizeMin: 48,
      sizeMax: 64,
      rotate: 4,
      zIndex: 3,
      flipOnOutgoing: false,
      mirrorOnOutgoing: false,
      className: "ecb-mario-hand ecb-mario-hand-right",
    },
  ],
};
