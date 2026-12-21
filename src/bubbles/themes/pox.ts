import type { BubbleStyle } from "../types";
import foxLeftEar from "@/assets/characters/fox-left-ear.png";
import foxRightEar from "@/assets/characters/fox-right-ear.png";
import foxLeftMuzzle from "@/assets/characters/fox-left-muzzle.png";
import foxRightMuzzle from "@/assets/characters/fox-right-muzzle.png";
import foxNose from "@/assets/characters/fox-nose.png";

/**
 * Pox — fox face. Ears and muzzle share a similar rate so the silhouette
 * stays coordinated; the nose is a smaller detail with a lower floor.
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
      left: 2,
      top: -24,
      width: 26,
      size: 0.17,
      sizeMin: 14,
      sizeMax: 26,
      zIndex: 2,
    },
    {
      src: foxRightEar,
      alt: "",
      right: 2,
      top: -24,
      width: 26,
      size: 0.17,
      sizeMin: 14,
      sizeMax: 26,
      zIndex: 2,
    },
    {
      src: foxLeftMuzzle,
      alt: "",
      left: -12,
      bottom: -12,
      width: 28,
      size: 0.19,
      sizeMin: 15,
      sizeMax: 28,
      zIndex: 2,
    },
    {
      src: foxRightMuzzle,
      alt: "",
      right: -12,
      bottom: -12,
      width: 28,
      size: 0.19,
      sizeMin: 15,
      sizeMax: 28,
      zIndex: 2,
    },
    {
      src: foxNose,
      alt: "",
      anchor: "bottom",
      x: 0,
      y: 6,
      width: 14,
      size: 0.08,
      sizeMin: 8,
      sizeMax: 14,
      zIndex: 3,
    },
  ],
};
