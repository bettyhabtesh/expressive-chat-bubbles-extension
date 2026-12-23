import { observeSiteDom } from "../shared/observer";

const OBSERVED_ATTRIBUTES = ["aria-busy", "id", "data-test-id"];

/** Observe Gemini's Angular-rendered conversation DOM and SPA navigation. */
export function observeGemini(onChange: () => void): () => void {
  return observeSiteDom(onChange, { observedAttributes: OBSERVED_ATTRIBUTES });
}
