import type { BubbleStyle } from "../types";
import { u } from "../utils/unit";
import pigSnout from "@/assets/characters/pig-snout.png";
import pigEar from "@/assets/characters/pig-ear.svg";
import pigLeg from "@/assets/characters/pig-leg.svg";
import pigEye from "@/assets/characters/pig-eye.png";
import pigTail from "@/assets/characters/pig-tail.png";

/**
 * Chombe — playful pig silhouette.
 * All parts are sized in character units. The face stays near the top of tall
 * messages and the legs stay near the corners. Seen from the side,
 * so there is one front leg and one back leg.
 * The pig keeps facing left on outgoing messages, toward the conversation,
 * instead of being mirrored to face the screen edge.
 */
export const chombeStyle: BubbleStyle = {
  id: "chombe",
  name: "Chombe",
  shape: "chombe",
  animated: true,
  bubble: {
    background: "#fa90aa",
    color: "#ffffff",
    borderRadius: "40px 44px 36px 34px",
    padding: "10px 16px",
    minWidth: 52,
    maxWidth: 280,
    fontWeight: 600,
    fontSize: 15,
  },
  decorations: [
    {
      src: pigLeg,
      alt: "",
      left: `min(${u(40)}, 22%)`,
      bottom: u(-11),
      width: u(15),
      height: u(17),
      zIndex: 0,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
    },
    {
      src: pigLeg,
      alt: "",
      right: `min(${u(40)}, 22%)`,
      bottom: u(-11),
      width: u(15),
      height: u(17),
      zIndex: 0,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
    },
    {
      src: pigTail,
      alt: "",
      right: u(-22),
      top: `min(${u(8)}, 24%)`,
      width: u(26),
      zIndex: 0,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
      className: "ecb-idle-wag ecb-pivot-left",
    },
    {
      src: pigSnout,
      alt: "",
      left: u(-15),
      top: `calc(min(50%, ${u(36)}) - ${u(16)})`,
      width: u(22),
      zIndex: 3,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
    },
    {
      src: pigEye,
      alt: "",
      left: u(9),
      top: `calc(min(50%, ${u(36)}) - ${u(11)})`,
      width: u(7),
      zIndex: 4,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
      className: "ecb-idle-blink",
    },
    {
      src: pigEar,
      alt: "",
      left: u(19),
      top: u(-15),
      width: u(22),
      zIndex: 3,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
      className: "ecb-idle-flick ecb-pivot-bottom",
    },
  ],
};
