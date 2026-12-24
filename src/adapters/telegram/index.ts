import { registerAdapter } from "../registry";
import { createStyleInstaller } from "../shared/styles";
import type { SiteAdapter } from "../types";
import integrationCss from "./integration.css?inline";
import { observeTelegram } from "./observer";
import { discoverTelegramMessages, findTelegramScroller } from "./selectors";

const installStyles = createStyleInstaller("ecb-telegram-integration-styles", integrationCss);

export const telegramAdapter: SiteAdapter = {
  id: "telegram",
  name: "Telegram Web",
  matches: ["https://web.telegram.org/*"],
  matchesUrl(url) {
    return new URL(url).hostname === "web.telegram.org";
  },
  discoverMessages(root) {
    installStyles();
    return discoverTelegramMessages(root);
  },
  observe: observeTelegram,
  scrollContainerOf: findTelegramScroller,
};

registerAdapter(telegramAdapter);
