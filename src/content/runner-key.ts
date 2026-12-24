/** Shared between this extension's scripts on a page, through `window`. */
export interface SiteRunner {
  /** Take all bubbles off, so the page can be read as the site drew it. */
  pause(): Promise<void>;
  resume(): Promise<void>;
}

// Apart from the runner itself, which brings the engine and its artwork.
export const RUNNER_KEY = "__ecbSiteController";
/** Set while the user is picking messages. */
export const PICKER_KEY = "__ecbPicker";
