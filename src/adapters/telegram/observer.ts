import { observeSiteDom } from "../shared/observer";

/**
 * Both Telegram apps add, replace and recycle message elements, so child list
 * changes cover new, older, edited and deleted messages. `data-mid` catches a
 * message that is filled in or confirmed in place.
 */
export function observeTelegram(onChange: () => void): () => void {
  return observeSiteDom(onChange, {
    observedAttributes: ["data-mid", "data-message-id"],
  });
}
