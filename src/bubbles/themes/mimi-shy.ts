import type { BubbleStyle } from "../types";
import { u } from "../utils/unit";
import mimiShy from "@/assets/characters/mimi-shy.png";

/**
 * Mimi Shy — a soft lilac cloud with the kitten hugging its left side.
 * She keeps her side for outgoing messages, so her face is never mirrored.
 */
export const mimiShyStyle: BubbleStyle = {
  id: "mimi-shy",
  name: "Mimi Shy",
  shape: "mimi-shy",
  animated: true,
  bubble: {
    background: "#d8b5f3",
    backgroundImage:
      "linear-gradient(145deg, #fdf6ff 0%, #f0dcff 38%, #d7b2f0 72%, #b886d8 100%)",
    color: "#3d1f57",
    borderWidth: "3px",
    borderStyle: "solid",
    borderRadius: "36px",
    padding: "12px 16px 14px",
    minWidth: 168,
    minHeight: 78,
    maxWidth: 300,
    fontWeight: 700,
    fontSize: 15,
  },
  decorations: [
    {
      src: mimiShy,
      alt: "",
      left: u(-37),
      bottom: u(-11),
      width: u(108),
      zIndex: 6,
      mirrorOnOutgoing: false,
      flipOnOutgoing: false,
      className: "ecb-idle-bob ecb-pivot-bottom",
    },
  ],
};
