/**
 * Message keys tied to the element itself, for sites that change a message's
 * ID while it is on screen (for example when a sent message is confirmed).
 */
export function createElementKeys(prefix: string): (element: Element) => string {
  const keys = new WeakMap<Element, string>();
  let next = 0;
  return (element) => {
    let key = keys.get(element);
    if (!key) {
      key = `${prefix}:${next++}`;
      keys.set(element, key);
    }
    return key;
  };
}
