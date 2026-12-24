import { resolveAdapter } from "@/src/adapters";
import { getRule, subscribeRules } from "@/src/picker/rules";
import { createSiteController } from "./controller";
import type { SiteRunner } from "./runner-key";

/** Keeps one controller running, and rebuilds it when the user picks again. */
export function startSiteRunner(paused = false): SiteRunner {
  let controller: ReturnType<typeof createSiteController> | null = null;
  let applied = "";
  // One at a time, so a controller is never replaced while it is starting.
  let queue = Promise.resolve();

  const apply = () => {
    queue = queue
      .then(async () => {
        controller?.destroy();
        controller = null;
        if (paused) return;
        const rule = await getRule(location.hostname);
        applied = JSON.stringify(rule);
        controller = createSiteController(resolveAdapter(location.href, rule));
        await controller.start();
      })
      .catch((error) => console.error("Could not start chat bubbles", error));
    return queue;
  };

  // Rules for other sites change too; those must not disturb this page.
  subscribeRules(async () => {
    if (JSON.stringify(await getRule(location.hostname)) !== applied) void apply();
  });
  void apply();

  return {
    pause() {
      paused = true;
      return apply();
    },
    resume() {
      paused = false;
      return apply();
    },
  };
}
