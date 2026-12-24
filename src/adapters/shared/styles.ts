/** Add an adapter's stylesheet to the page once. */
export function createStyleInstaller(id: string, css: string): () => void {
  return () => {
    if (!document.head || document.getElementById(id)) return;
    const style = document.createElement("style");
    style.id = id;
    style.textContent = css;
    document.head.appendChild(style);
  };
}
