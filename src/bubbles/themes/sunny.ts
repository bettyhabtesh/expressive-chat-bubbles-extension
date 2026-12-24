import type { BubbleStyle } from "../types";
import { u } from "../utils/unit";
import chickFoot from "@/assets/characters/chick-foot.svg";
import chickFace from "@/assets/characters/chick-face.png";

/**
 * Sunny — cheerful chick: yellow pill body + fuzzy head capped on top.
 * Text is dark brown: white on this yellow is too faint to read.
 */
export const sunnyStyle: BubbleStyle = {
  id: "sunny",
  name: "Sunny",
  shape: "sunny",
  animated: true,
  bubble: {
    background: "#ffce00",
    color: "#553300",
    borderRadius: "999px",
    padding: "12px 22px",
    minWidth: 56,
    maxWidth: 300,
    fontWeight: 600,
    fontSize: 15,
  },
  decorations: [
    {
      src: chickFoot,
      alt: "",
      left: `calc(50% - ${u(22)})`,
      bottom: u(-10),
      width: u(17),
      zIndex: 0,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
    },
    {
      src: chickFoot,
      alt: "",
      right: `calc(50% - ${u(22)})`,
      bottom: u(-10),
      width: u(17),
      zIndex: 0,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
    },
    {
      src: chickFace,
      alt: "",
      left: `calc(50% - ${u(37)})`,
      // A very short message is round on top, so the head settles into it.
      top: `calc(${u(-30.5)} + clamp(0px, (120px - var(--ecb-cw, 160px)) * 0.1, 6px))`,
      width: u(74),
      zIndex: 4,
      flipOnOutgoing: false,
      className: "ecb-idle-breathe ecb-pivot-bottom",
    },
  ],
};
