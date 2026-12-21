/** Expand a CSS padding shorthand into four side lengths. */
export function parsePadding(padding: string | undefined): {
  top: string;
  right: string;
  bottom: string;
  left: string;
} {
  const fallback = { top: "12px", right: "18px", bottom: "12px", left: "18px" };
  if (!padding || !padding.trim()) return fallback;

  const parts = padding.trim().split(/\s+/);
  if (parts.length === 1) {
    const v = parts[0]!;
    return { top: v, right: v, bottom: v, left: v };
  }
  if (parts.length === 2) {
    return {
      top: parts[0]!,
      right: parts[1]!,
      bottom: parts[0]!,
      left: parts[1]!,
    };
  }
  if (parts.length === 3) {
    return {
      top: parts[0]!,
      right: parts[1]!,
      bottom: parts[2]!,
      left: parts[1]!,
    };
  }
  return {
    top: parts[0]!,
    right: parts[1]!,
    bottom: parts[2]!,
    left: parts[3]!,
  };
}
