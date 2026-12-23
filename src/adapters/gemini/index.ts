import integrationCss from "./integration.css?inline";
import { registerAdapter } from "../registry";
import type { SiteAdapter } from "../types";
import { observeGemini } from "./observer";
import { discoverGeminiMessages } from "./selectors";

let stylesInstalled = false;
function installIntegrationStyles(): void {
  if (stylesInstalled || !document.head) return;
  stylesInstalled = true;
  const style = document.createElement("style");
  style.id = "ecb-gemini-integration-styles";
  style.textContent = integrationCss;
  document.head.appendChild(style);
}

export const geminiAdapter: SiteAdapter = {
  id: "gemini",
  name: "Gemini",
  matches: ["https://gemini.google.com/*"],
  matchesUrl(url: string): boolean {
    try {
      const parsed = new URL(url);
      return parsed.hostname === "gemini.google.com";
    } catch {
      return false;
    }
  },
  discoverMessages(root?: ParentNode) {
    installIntegrationStyles();
    return discoverGeminiMessages(root);
  },
  observe(onChange: () => void) {
    installIntegrationStyles();
    return observeGemini(onChange);
  },
};

registerAdapter(geminiAdapter);

export { discoverGeminiMessages } from "./selectors";
export { observeGemini } from "./observer";
