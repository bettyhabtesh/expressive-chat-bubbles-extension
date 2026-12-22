import "@/src/adapters/chatgpt";
import { findAdapterForUrl } from "@/src/adapters/registry";
import { createSiteController } from "@/src/content/controller";

export default defineContentScript({
  matches: ["https://chatgpt.com/*"],
  cssInjectionMode: "manual",
  main() {
    const adapter = findAdapterForUrl(location.href);
    if (!adapter) return;

    // Guard against double initialization from overlapping injections.
    const globalKey = "__ecbSiteController";
    const holder = window as unknown as Record<string, unknown>;
    if (holder[globalKey]) return;

    const controller = createSiteController(adapter);
    holder[globalKey] = controller;
    void controller.start();
  },
});
