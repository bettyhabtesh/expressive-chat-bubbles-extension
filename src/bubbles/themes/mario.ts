import type { BubbleStyle } from "../types";
import { u } from "../utils/unit";
import marioHead from "@/assets/characters/mario-head.svg";
import marioLeftHand from "@/assets/characters/mario-left-hand.svg";
import marioRightHand from "@/assets/characters/mario-right-hand.svg";

/**
 * Mario — a warm bubble held by the supplied head and two hands.
 * The assets stay separate so each one can be positioned independently and
 * the left hand always stays on the left (the right hand always on the right).
 */
export const marioStyle: BubbleStyle = {
  id: "mario",
  name: "Mario",
  shape: "mario",
  animated: true,
  bubble: {
    background: "#FFDBB4",
    color: "#173a52",
    padding: "14px 18px 16px",
    minWidth: 140,
    maxWidth: 306,
    fontWeight: 600,
    fontSize: 15,
  },
  decorations: [
    {
      src: marioHead,
      alt: "",
      left: `calc(50% - ${u(48)})`,
      top: u(-54),
      width: u(96),
      zIndex: 0,
      flipOnOutgoing: false,
      className: "ecb-idle-breathe ecb-pivot-bottom",
    },
    {
      src: marioRightHand,
      alt: "",
      left: u(-38),
      top: `calc(min(50%, ${u(44)}) - ${u(13)})`,
      width: u(44),
      rotate: -4,
      zIndex: 3,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
      className: "ecb-idle-flick ecb-mario-hand-left",
    },
    {
      src: marioLeftHand,
      alt: "",
      right: u(-38),
      top: `calc(min(50%, ${u(44)}) - ${u(13)})`,
      width: u(44),
      rotate: 4,
      zIndex: 3,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
      className: "ecb-idle-flick ecb-mario-hand-right",
    },
  ],
};
