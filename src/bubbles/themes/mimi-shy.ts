import type { BubbleStyle } from "../types";
import mimiShy from "@/assets/characters/mimi-shy.png";

/**
 * Mimi Shy — a soft lilac cloud with the kitten hugging its top-right rim.
 * The paws move sides for outgoing messages without mirroring her face.
 */
export const mimiShyStyle: BubbleStyle = {
  id: "mimi-shy",
  name: "Mimi Shy",
  shape: "mimi-shy",
  // animated: true,
  bubble: {
    background: "#d8b5f3",
    backgroundImage:
      "linear-gradient(145deg, #fdf6ff 0%, #f0dcff 38%, #d7b2f0 72%, #b886d8 100%)",
    color: "#3d1f57",
    // border: "3px solid #f8edff",
    borderWidth: "3px",
    // borderColor: "#f8edff",
    borderStyle: "solid",
    borderRadius: "68px 82px 50px 62px / 58px 50px 70px 56px",
    padding: "12px 16px 14px",
    minWidth: 196,
    maxWidth: 300,
    // boxShadow:
    //   "0 0 0 3px #d9b5f3, 0 0 0 6px #8a5cb8, 0 12px 24px rgba(96, 56, 140, 0.22), inset 0 2px 0 rgba(255, 255, 255, 0.62)",
    fontWeight: 700,
    fontSize: 15,
  },
  decorations: [
    {
      src: mimiShy,
      alt: "",
      left: -46,
      bottom: -18,
      width: 146,
      size: 0.66,
      sizeMin: 102,
      sizeMax: 146,
      zIndex: 6,
      flipOnOutgoing: false,
      mirrorOnOutgoing: false,
      className: "ecb-ms-character",
    },
  ],
};
