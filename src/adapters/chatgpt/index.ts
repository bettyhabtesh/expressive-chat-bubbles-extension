import { registerAdapter } from "../registry";
import type { SiteAdapter } from "../types";
import { observeChatGpt } from "./observer";
import { discoverChatGptMessages } from "./selectors";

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
    return discoverChatGptMessages(root);
  },
  observe(onChange: () => void) {
    return observeChatGpt(onChange);
  },
};

registerAdapter(chatGptAdapter);

export { discoverChatGptMessages } from "./selectors";
export { observeChatGpt } from "./observer";
