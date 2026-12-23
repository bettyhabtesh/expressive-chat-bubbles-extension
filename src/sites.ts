/** Supported chat sites shown in the popup and used for per-site settings. */
export const SUPPORTED_SITES = [
  { id: "chatgpt", name: "ChatGPT" },
  { id: "claude", name: "Claude" },
  { id: "gemini", name: "Gemini" },
] as const;

export type SupportedSiteId = (typeof SUPPORTED_SITES)[number]["id"];
