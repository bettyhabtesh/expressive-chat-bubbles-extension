import integrationCss from "./integration.css?inline";
import { registerAdapter } from "../registry";
import type { SiteAdapter } from "../types";
import { observeClaude } from "./observer";
import { discoverClaudeMessages } from "./selectors";

let stylesInstalled = false;
function installIntegrationStyles(): void {
  if (stylesInstalled || !document.head) return;
  stylesInstalled = true;
  const style = document.createElement("style");
  style.id = "ecb-claude-integration-styles";
  style.textContent = integrationCss;
  document.head.appendChild(style);
}

export const claudeAdapter: SiteAdapter = {
  id: "claude",
  name: "Claude",
  matches: ["https://claude.ai/*", "https://www.claude.ai/*"],
  matchesUrl(url: string): boolean {
    try {
      const parsed = new URL(url);
      return (
        parsed.hostname === "claude.ai" || parsed.hostname === "www.claude.ai"
      );
    } catch {
      return false;
    }
  },
  discoverMessages(root?: ParentNode) {
    installIntegrationStyles();
    return discoverClaudeMessages(root);
  },
  observe(onChange: () => void) {
    installIntegrationStyles();
    return observeClaude(onChange);
  },
};

registerAdapter(claudeAdapter);

export { discoverClaudeMessages } from "./selectors";
export { observeClaude } from "./observer";
