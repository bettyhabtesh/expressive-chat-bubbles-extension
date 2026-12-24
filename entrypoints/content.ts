import { DEDICATED_MATCHES } from "@/src/adapters/matches";
import { startSiteRunner } from "@/src/content/runner";
import { PICKER_KEY, RUNNER_KEY } from "@/src/content/runner-key";

/**
 * Runs from the manifest on sites with a dedicated adapter. On other sites the
 * background injects it, once the detector has recognized a conversation or
 * the user has pointed one out.
 */
export default defineContentScript({
  matches: DEDICATED_MATCHES,
  cssInjectionMode: "manual",
  main() {
    // Guard against double initialization from overlapping injections.
    const holder = window as unknown as Record<string, unknown>;
    if (holder[RUNNER_KEY]) return;
    holder[RUNNER_KEY] = startSiteRunner(Boolean(holder[PICKER_KEY]));
  },
});
