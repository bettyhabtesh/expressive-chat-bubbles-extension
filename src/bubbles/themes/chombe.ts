import type { BubbleStyle } from "../types";
import pigSnout from "@/assets/characters/pig-snout.png";
import pigEar from "@/assets/characters/pig-ear.png";
import pigEye from "@/assets/characters/pig-eye.png";
import pigTail from "@/assets/characters/pig-tail.png";

/**
 * Chombe — playful pig silhouette.
 * Snout is the primary silhouette (higher minimum); ear tracks it;
 * eye and tail are details that scale more aggressively on small bubbles.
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
      src: pigSnout,
      alt: "",
      anchor: "left",
      x: -16,
      y: 4,
      width: 22,
      size: 0.15,
      sizeMin: 10,
      sizeMax: 22,
      zIndex: 3,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
    },
    {
      src: pigEar,
      alt: "",
      left: 18,
      top: -10,
      width: 30,
      size: 0.2,
      sizeMin: 14,
      sizeMax: 30,
      zIndex: -1,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
    },
    {
      src: pigEye,
      alt: "",
      anchor: "left",
      x: 10,
      y: -6,
      width: 8,
      size: 0.05,
      sizeMin: 5,
      sizeMax: 8,
      zIndex: 4,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
    },
    {
      src: pigTail,
      alt: "",
      right: -16,
      top: 2,
      width: 30,
      size: 0.2,
      sizeMin: 14,
      sizeMax: 30,
      zIndex: -1,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
    },
  ],
};
