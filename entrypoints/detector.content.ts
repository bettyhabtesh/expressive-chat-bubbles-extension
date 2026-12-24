import { browser } from "#imports";
import { detectConversation } from "@/src/adapters/generic/detect";
import { matchRule } from "@/src/picker/match";
import { getRule, RULES_STORAGE_KEY } from "@/src/picker/rules";
import { ACTIVATE_MESSAGE } from "@/src/messages";
import { isExtensionEnabled, SETTINGS_STORAGE_KEY } from "@/src/settings/key";

const CHECK_INTERVAL_MS = 1000;

/**
 * Small script for sites without a dedicated adapter. It only answers "is this
 * a conversation?", from the user's own selection or by detection, and then asks for the bubble engine, so ordinary pages never
 * load the engine or its artwork. Registered by the background after the user
 * grants access.
 */
export default defineContentScript({
  matches: [],
  registration: "runtime",
  main() {
    const holder = window as unknown as Record<string, unknown>;
    if (holder.__ecbDetector || holder.__ecbSiteController) return;
    holder.__ecbDetector = true;

    let timer: number | undefined;

    const stop = () => {
      observer.disconnect();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
      browser.storage.onChanged.removeListener(onStorage);
    };

    const check = async () => {
      timer = undefined;
      if (document.hidden) return;
      const rule = await getRule(location.hostname);
      const isConversation =
        (rule && matchRule(document, rule).length > 0) || detectConversation(document).length > 0;
      if (!isConversation) return;
      if (!(await isExtensionEnabled())) return;
      stop();
      await browser.runtime.sendMessage(ACTIVATE_MESSAGE).catch(() => {});
    };

    function schedule() {
      timer ??= window.setTimeout(() => void check(), CHECK_INTERVAL_MS);
    }
    function onStorage(changes: Record<string, unknown>) {
      if (SETTINGS_STORAGE_KEY in changes || RULES_STORAGE_KEY in changes) schedule();
    }

    const observer = new MutationObserver(schedule);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener("visibilitychange", schedule);
    browser.storage.onChanged.addListener(onStorage);
    void check();
  },
});
