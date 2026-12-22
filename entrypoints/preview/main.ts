import "@/src/bubbles/styles/ecb-base.css";
import "./style.css";

import { listBubbleStyles, getBubbleStyle } from "@/src/bubbles/themes/registry";
import type { BubbleSide, BubbleStyle } from "@/src/bubbles/types";
import { renderBubble, type RenderedBubble } from "@/src/engine/renderBubble";
import { installShapeStyles } from "@/src/engine/shapeStyles";

type CaseDef = { id: string; label: string; message: string };

const CASES: CaseDef[] = [
  { id: "short", label: "Short", message: "Hi!" },
  {
    id: "long",
    label: "Long",
    message:
      "This is a longer message to check wrapping, decoration anchoring, and how the bubble grows without covering the text.",
  },
  {
    id: "multiline",
    label: "Multiline",
    message: "Line one.\nLine two is a bit longer.\nThird line!",
  },
];

const SIDES: { side: BubbleSide; label: string }[] = [
  { side: "incoming", label: "Incoming / assistant" },
  { side: "outgoing", label: "Outgoing / user" },
];

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  children: Array<Node | string> = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "className") node.className = v;
    else if (k === "text") node.textContent = v;
    else node.setAttribute(k, v);
  }
  for (const child of children) {
    node.append(child instanceof Node ? child : document.createTextNode(child));
  }
  return node;
}

function getStylesOrdered(): BubbleStyle[] {
  // Registry preserves insertion order (built-ins seeded in the intended order).
  return listBubbleStyles();
}

// Shape CSS is scoped per theme (the migrated global CSS files otherwise collide).
installShapeStyles();

const styles = getStylesOrdered();
const app = document.getElementById("app");
if (!app) throw new Error("#app not found");

const header = el("div", { className: "header" }, [
  el("h1", { text: "Expressive Chat Bubbles — Rendering Preview" }),
  el("p", {
    text:
      "Isolated DOM renderer preview (no React ChatBubble component). Each theme is rendered from its migrated config, assets, utilities, and CSS for both incoming and outgoing sides.",
  }),
]);

// Toolbar
const toolbar = el("div", { className: "toolbar" });

const themeControl = el("label", { className: "control" }, [
  el("span", { text: "Theme" }),
]);
const themeSelect = el("select", { id: "theme-select" }) as HTMLSelectElement;
themeSelect.appendChild(el("option", { value: "__all__", text: "All themes" }));
for (const s of styles) {
  themeSelect.appendChild(el("option", { value: s.id, text: `${s.name} (${s.id})` }));
}
themeControl.appendChild(themeSelect);

const caseControl = el("label", { className: "control" }, [
  el("span", { text: "Message case" }),
]);
const caseSelect = el("select", { id: "case-select" }) as HTMLSelectElement;
caseSelect.appendChild(el("option", { value: "__all__", text: "All cases" }));
for (const c of CASES) {
  caseSelect.appendChild(el("option", { value: c.id, text: c.label }));
}
caseControl.appendChild(caseSelect);

const scaleControl = el("label", { className: "control" }, [
  el("span", { text: "Preview scale" }),
]);
const scaleSelect = el("select", { id: "scale-select" }) as HTMLSelectElement;
const scales: Array<[string, string]> = [
  ["100%", "1"],
  ["90%", "0.9"],
  ["80%", "0.8"],
  ["110%", "1.1"],
  ["125%", "1.25"],
];
for (const [label, value] of scales) {
  const opt = el("option", { value, text: label }) as HTMLOptionElement;
  if (value === "1") opt.selected = true;
  scaleSelect.appendChild(opt);
}
scaleControl.appendChild(scaleSelect);

const outlineRow = el("div", { className: "control-row" });
const outlineToggle = el("input", { type: "checkbox", id: "outline-toggle" }) as HTMLInputElement;
const outlineLabel = el("label", { for: "outline-toggle" });
outlineLabel.append(outlineToggle, document.createTextNode("Show surface outlines"));
outlineRow.appendChild(outlineLabel);

const meta = el("div", { className: "meta", text: `${styles.length} themes loaded` });

toolbar.append(themeControl, caseControl, scaleControl, outlineRow, meta);

const sectionsRoot = el("div", { className: "sections" });
const footerNote = el("div", {
  className: "footer-note",
  text:
    "Notes: message text is rendered as plain text nodes (no innerHTML). Outgoing side uses the same mirrorDecorations() utility as the library. Decoration sizing uses measured --ecb-cw/--ecb-ch via ResizeObserver.",
});

app.append(header, toolbar, sectionsRoot, footerNote);

// Track rendered instances so we can cleanly rebuild.
let rendered: RenderedBubble[] = [];

function clearRendered(): void {
  for (const r of rendered) r.destroy();
  rendered = [];
  sectionsRoot.replaceChildren();
}

function renderAll(): void {
  clearRendered();

  const themeFilter = themeSelect.value;
  const caseFilter = caseSelect.value;
  const scale = Number(scaleSelect.value || "1");
  const showOutlines = outlineToggle.checked;

  const visibleStyles: BubbleStyle[] = themeFilter === "__all__" ? styles : styles.filter((s) => s.id === themeFilter);
  const visibleCases: CaseDef[] = caseFilter === "__all__" ? CASES : CASES.filter((c) => c.id === caseFilter);

  for (const style of visibleStyles) {
    const section = el("section", { className: "theme-section", "data-theme": style.id });

    const headerRow = el("div", { className: "theme-header" }, [
      el("h2", { text: style.name }),
      el("span", { className: "shape", text: `shape: ${style.shape ?? "default"}` }),
      el("span", { className: "note", text: `id: ${style.id} · animated: ${style.animated ? "yes" : "no"}` }),
    ]);

    const columns = el("div", { className: "columns" });

    for (const { side, label } of SIDES) {
      const col = el("div", { className: "side-col" });
      col.appendChild(el("div", { className: "side-label", text: label }));

      const list = el("div", { className: `bubble-list ${side}` });

      for (const c of visibleCases) {
        const row = el("div", { className: `bubble-row ${side}` });
        row.appendChild(el("div", { className: "case-label", text: c.label }));

        const mount = el("div", { className: "bubble-mount" });
        // Scale wrapper (keeps layout simple).
        mount.style.transform = `scale(${scale})`;
        mount.style.transformOrigin = side === "outgoing" ? "top right" : "top left";
        // Reserve space so scaled bubbles don't overlap oddly; simple margin compensation.
        // Avoid negative horizontal margins: they shrink the mount's available width and
        // disturb the bubble frame's padding at scale < 1.
        if (scale !== 1) {
          const compensation = Math.max(0, (scale - 1) * 20);
          mount.style.marginBottom = `${(scale - 1) * 20}px`;
          mount.style.marginRight = side === "outgoing" ? `${compensation}px` : "0";
          mount.style.marginLeft = side === "outgoing" ? "0" : `${compensation}px`;
        }

        const bubble = renderBubble({
          style,
          message: c.message,
          side,
        });

        // Optional debug outline on the surface.
        if (showOutlines) {
          const surface = bubble.root.querySelector<HTMLElement>(".ecb-ext-surface");
          if (surface) {
            surface.style.outline = "1px dashed rgba(200, 80, 60, 0.7)";
            surface.style.outlineOffset = "-1px";
          }
        }

        mount.appendChild(bubble.root);
        row.appendChild(mount);
        list.appendChild(row);
        rendered.push(bubble);
      }

      col.appendChild(list);
      columns.appendChild(col);
    }

    section.append(headerRow, columns);
    sectionsRoot.appendChild(section);
  }
}

themeSelect.addEventListener("change", renderAll);
caseSelect.addEventListener("change", renderAll);
scaleSelect.addEventListener("change", renderAll);
outlineToggle.addEventListener("change", renderAll);

// Initial render.
renderAll();

// Expose for quick console debugging (dev-only preview page).
(window as unknown as { __ecbPreview: unknown }).__ecbPreview = {
  styles,
  getBubbleStyle,
  renderBubble,
  rerender: renderAll,
};
