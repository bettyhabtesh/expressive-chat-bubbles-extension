/**
 * Express a length in character units (`--ecb-u`, see ecb-base.css).
 *
 * Every part of a character uses the same unit, so the parts keep their
 * proportions and spacing to each other at any bubble size.
 */
export function u(n: number): string {
  return `calc(var(--ecb-u, 1px) * ${n})`;
}
