import { browser } from "#imports";
import { PICKER_KEY, RUNNER_KEY, type SiteRunner } from "@/src/content/runner-key";
import { ACTIVATE_MESSAGE } from "@/src/messages";
import { saveRule } from "@/src/picker/rules";
import { pickMessages } from "@/src/picker/ui";

/**
 * Opens the message picker on the current page. Injected only when the user
 * asks for it in the popup, and gone again once they save or cancel.
 */
export default defineContentScript({
  matches: [],
  registration: "runtime",
  async main() {
    const holder = window as unknown as Record<string, unknown>;
    if (holder[PICKER_KEY]) return;
    holder[PICKER_KEY] = true;
    // Looked up each time, since bubbles can start on the page meanwhile.
    const runner = () => holder[RUNNER_KEY] as SiteRunner | undefined;
    try {
      await runner()?.pause();
      const rule = await pickMessages();
      if (!rule) return;
      await saveRule(location.hostname, rule);
      await browser.runtime.sendMessage(ACTIVATE_MESSAGE).catch(() => {});
    } finally {
      holder[PICKER_KEY] = false;
      await runner()?.resume();
    }
  },
});
