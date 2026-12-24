import { browser } from "#imports";
import { grantedPatterns, onUniversalAccessChange } from "@/src/access";
import { DEDICATED_MATCHES } from "@/src/adapters/matches";
import { ACTIVATE_MESSAGE } from "@/src/messages";
import { openPendingPicker } from "@/src/picker/open";

const DETECTOR_ID = "ecb-detector";
const DETECTOR_FILE = "/content-scripts/detector.js";
const ENGINE_FILE = "/content-scripts/content.js";

/** Match the registered detector to the access the user has granted. */
async function syncDetector(): Promise<void> {
  const [matches, [registered]] = await Promise.all([
    grantedPatterns(),
    browser.scripting.getRegisteredContentScripts({ ids: [DETECTOR_ID] }),
  ]);
  if (matches.length === 0) {
    if (registered) await browser.scripting.unregisterContentScripts({ ids: [DETECTOR_ID] });
    return;
  }

  const before = [...(registered?.matches ?? [])].sort();
  if (before.join() === matches.join()) return;
  if (registered) {
    await browser.scripting.updateContentScripts([{ id: DETECTOR_ID, js: [DETECTOR_FILE], matches }]);
  } else {
    await browser.scripting.registerContentScripts([
      {
        id: DETECTOR_ID,
        js: [DETECTOR_FILE],
        matches,
        excludeMatches: DEDICATED_MATCHES,
        runAt: "document_idle",
      },
    ]);
  }
  await detectInOpenTabs(matches.filter((match) => !before.includes(match)));
}

/** Cover tabs that were already open, so nobody has to reload them. */
async function detectInOpenTabs(matches: string[]): Promise<void> {
  if (matches.length === 0) return;
  const dedicated = DEDICATED_MATCHES.map((match) => match.slice(0, -1));
  const tabs = await browser.tabs.query({ url: matches, discarded: false });
  await Promise.allSettled(
    tabs
      .filter(({ url }) => !dedicated.some((prefix) => url?.startsWith(prefix)))
      .map(({ id }) =>
        browser.scripting.executeScript({ target: { tabId: id! }, files: [DETECTOR_FILE] }),
      ),
  );
}

export default defineBackground(() => {
  // One at a time: several events can arrive together, such as on update.
  let queue = Promise.resolve();
  const sync = () => {
    queue = queue.then(syncDetector).catch((error) => {
      console.error("Could not update website access", error);
    });
  };

  // Updates clear registered scripts, so check on every start as well. The
  // plain call covers the extension being switched back on, which has no event.
  browser.runtime.onInstalled.addListener(sync);
  browser.runtime.onStartup.addListener(sync);
  onUniversalAccessChange(sync);
  // The browser's dialog can close the popup, so picking continues from here.
  browser.permissions.onAdded.addListener(() => void openPendingPicker());
  sync();

  browser.runtime.onMessage.addListener((message, sender) => {
    if (message !== ACTIVATE_MESSAGE || sender.id !== browser.runtime.id) return;
    const tabId = sender.tab?.id;
    if (tabId == null) return;
    browser.scripting
      .executeScript({
        target: { tabId, frameIds: [sender.frameId ?? 0] },
        files: [ENGINE_FILE],
      })
      // The tab was closed, or access was withdrawn in the meantime.
      .catch(() => {});
  });
});
