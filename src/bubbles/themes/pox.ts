import type { BubbleStyle } from "../types";
import { u } from "../utils/unit";
import foxLeftEar from "@/assets/characters/fox-left-ear.png";
import foxRightEar from "@/assets/characters/fox-right-ear.png";
import foxLeftMuzzle from "@/assets/characters/fox-left-muzzle.png";
import foxRightMuzzle from "@/assets/characters/fox-right-muzzle.png";
import foxNose from "@/assets/characters/fox-nose.png";

/**
 * Pox — fox face. Ears, cheeks and nose share one character unit so the
 * face stays coordinated at any size.
 */
export const poxStyle: BubbleStyle = {
  id: "pox",
  name: "Pox",
  shape: "pox",
  animated: true,
  bubble: {
    background: "#ed521e",
    color: "#ffffff",
    borderRadius: "12px",
    padding: "12px 16px",
    minWidth: 52,
    maxWidth: 280,
    fontWeight: 600,
    fontSize: 15,
  },
  decorations: [
    {
      src: foxLeftEar,
      alt: "",
      left: u(3),
      top: u(-25),
      width: u(28),
      zIndex: 2,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
      className: "ecb-idle-flick ecb-pivot-bottom",
    },
    {
      src: foxRightEar,
      alt: "",
      right: u(3),
      top: u(-25),
      width: u(28),
      zIndex: 2,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
      className: "ecb-idle-flick ecb-pivot-bottom",
    },
    {
      src: foxLeftMuzzle,
      alt: "",
      left: u(-11),
      bottom: u(-11),
      width: u(28),
      zIndex: 2,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
    },
    {
      src: foxRightMuzzle,
      alt: "",
      right: u(-11),
      bottom: u(-11),
      width: u(28),
      zIndex: 2,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
    },
    {
      src: foxNose,
      alt: "",
      left: `calc(50% - ${u(8)})`,
      bottom: u(-5),
      width: u(16),
      zIndex: 3,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
    },
  ],
};
