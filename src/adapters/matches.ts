/**
 * Websites with a dedicated adapter. The extension runs here from install, and
 * the universal detector skips them. Adding a platform takes three steps: its
 * adapter folder, an import in `./index.ts`, and its addresses here.
 *
 * Keep this file free of imports: the manifest is built from it.
 */
export const DEDICATED_MATCHES = [
  "https://chatgpt.com/*",
  "https://claude.ai/*",
  "https://www.claude.ai/*",
  "https://gemini.google.com/*",
  "https://web.telegram.org/*",
];

/** Optional access the user can grant for universal support. */
export const ALL_SITES = "https://*/*";
