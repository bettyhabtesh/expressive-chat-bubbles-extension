import integrationCss from "./integration.css?inline";
import { registerAdapter } from "../registry";
import type { SiteAdapter } from "../types";
import { observeChatGpt } from "./observer";
import { discoverChatGptMessages } from "./selectors";

let stylesInstalled = false;
function installIntegrationStyles(): void {
  if (stylesInstalled || !document.head) return;
  stylesInstalled = true;
  const style = document.createElement("style");
  style.id = "ecb-chatgpt-integration-styles";
  style.textContent = integrationCss;
  document.head.appendChild(style);
}

export const chatGptAdapter: SiteAdapter = {
  id: "chatgpt",
  name: "ChatGPT",
  matches: ["https://chatgpt.com/*"],
  matchesUrl(url: string): boolean {
    try {
      const parsed = new URL(url);
      return parsed.hostname === "chatgpt.com" || parsed.hostname === "www.chatgpt.com";
    } catch {
      return false;
    }
  },
  discoverMessages(root?: ParentNode) {
    installIntegrationStyles();
    return discoverChatGptMessages(root);
  },
  observe(onChange: () => void) {
    installIntegrationStyles();
    return observeChatGpt(onChange);
  },
};

registerAdapter(chatGptAdapter);

export { discoverChatGptMessages } from "./selectors";
export { observeChatGpt } from "./observer";
