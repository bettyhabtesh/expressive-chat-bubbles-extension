import { observeSiteDom } from "../shared/observer";

const OBSERVED_ATTRIBUTES = [
  "data-testid",
  "data-cds",
  "data-turn-key",
  "data-is-streaming",
  "data-user-message-bubble",
  "data-test-render-count",
  "data-perf-row-streaming",
];

/** Observe Claude's React-managed conversation DOM and SPA navigation. */
export function observeClaude(onChange: () => void): () => void {
  return observeSiteDom(onChange, { observedAttributes: OBSERVED_ATTRIBUTES });
}
