import type { MessageRole } from "@/src/adapters/types";
import type { SiteRule } from "./rules";
import { buildSelectors, larger, smaller, snapToMessage, type Selection } from "./selectors";
import css from "./ui.css?inline";

interface Pick {
  /** The spot that was clicked; adjusting never goes further in than this. */
  target: HTMLElement;
  message: HTMLElement;
}

interface Action {
  label: string;
  run: () => void;
  main?: boolean;
  disabled?: boolean;
}

const MAX_OUTLINES = 60;
/** Everything a site might react to while the user is only pointing. */
const BLOCKED = [
  "pointerdown",
  "pointerup",
  "mousedown",
  "mouseup",
  "touchstart",
  "touchend",
  "click",
  "dblclick",
  "auxclick",
  "contextmenu",
  "dragstart",
];

const OWNER: Record<MessageRole, string> = { outgoing: "you sent", incoming: "you received" };

/**
 * Lets the user point at one sent and one received message, and shows what
 * else that finds. Resolves with the rule, or null when they back out.
 */
export function pickMessages(): Promise<SiteRule | null> {
  return new Promise((resolve) => {
    const host = document.createElement("div");
    host.setAttribute("data-ecb-site-decor", "true");
    const root = host.attachShadow({ mode: "open" });
    // Built by hand: some sites forbid assigning HTML strings.
    const add = (parent: ParentNode, tag: string, className: string) => {
      const element = document.createElement(tag);
      element.className = className;
      parent.append(element);
      return element;
    };
    add(root, "style", "").textContent = css;
    const outlines = add(root, "div", "outlines");
    const bar = add(root, "div", "bar");
    bar.setAttribute("role", "dialog");
    bar.setAttribute("aria-label", "Pick messages");
    const text = add(bar, "div", "text");
    text.setAttribute("aria-live", "polite");
    const title = add(text, "p", "title");
    const note = add(text, "p", "note");
    const actions = add(bar, "div", "actions");

    let side: MessageRole = "outgoing";
    const picks: Partial<Record<MessageRole, Pick>> = {};
    let found: Partial<Record<MessageRole, Selection | null>> = {};
    let hovered: HTMLElement | null = null;
    let pointedAt: EventTarget | null = null;
    let problem = "";
    let frame = 0;

    const isOurs = (event: Event) => event.composedPath().includes(host);

    function finish(rule: SiteRule | null): void {
      cancelAnimationFrame(frame);
      for (const type of BLOCKED) window.removeEventListener(type, onPointer, true);
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("keydown", onKey, true);
      host.remove();
      resolve(rule);
    }

    function save(): void {
      const outgoing = found.outgoing?.selectors ?? [];
      const incoming = found.incoming?.selectors ?? [];
      if (outgoing.length + incoming.length > 0) finish({ version: 1, outgoing, incoming });
    }

    /** Each side is worked out again, since each must keep clear of the other. */
    function search(): void {
      const sent = picks.outgoing?.message ?? null;
      const received = picks.incoming?.message ?? null;
      found = {};
      if (sent) found.outgoing = buildSelectors(sent, received);
      if (received) {
        found.incoming = buildSelectors(received, sent, found.outgoing?.matches ?? []);
      }
    }

    /** Both were picked, but nothing in the page tells them apart. */
    function looksIdentical(): boolean {
      const { outgoing, incoming } = picks;
      if (!outgoing || !incoming || (found.outgoing && found.incoming)) return false;
      return buildSelectors(incoming.message) != null && buildSelectors(outgoing.message) != null;
    }

    function resize(next: HTMLElement | null): void {
      const pick = picks[side];
      if (!pick || !next) return;
      picks[side] = { ...pick, message: next };
      search();
      render();
    }

    const grow = () => {
      const pick = picks[side];
      if (pick) resize(larger(pick.message));
    };
    const shrink = () => {
      const pick = picks[side];
      if (pick) resize(smaller(pick.message, pick.target));
    };

    function goTo(next: MessageRole): void {
      side = next;
      hovered = null;
      problem = "";
      render();
    }

    function confirm(): void {
      if (!found[side]) return;
      if (side === "outgoing") goTo("incoming");
      else save();
    }

    function useForAll(): void {
      const all = picks.incoming && buildSelectors(picks.incoming.message);
      if (all) finish({ version: 1, outgoing: [], incoming: all.selectors });
    }

    function pickAt(target: HTMLElement): void {
      const message = snapToMessage(target);
      const other = picks[side === "outgoing" ? "incoming" : "outgoing"]?.message;
      if (!message) problem = "There is no message text there. Click the words of a message.";
      else if (other && (other.contains(message) || message.contains(other))) {
        problem = "That is the message you picked as yours. Click one you received.";
      } else {
        problem = "";
        picks[side] = { target, message };
        search();
      }
      hovered = null;
      render();
    }

    function show(heading: string, detail: string, list: Action[]): void {
      title.textContent = heading;
      note.textContent = detail;
      const focused = (root.activeElement as HTMLElement | null)?.textContent;
      actions.replaceChildren(
        ...list.map(({ label, run, main, disabled }) => {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = label;
          button.disabled = disabled ?? false;
          button.toggleAttribute("data-main", main ?? false);
          button.addEventListener("click", run);
          return button;
        }),
      );
      // Rebuilding the buttons must not throw keyboard users back to the page.
      if (focused) {
        const buttons = [...actions.querySelectorAll("button")];
        const same = buttons.find((b) => b.textContent === focused && !b.disabled);
        (same ?? buttons.find((b) => !b.disabled))?.focus();
      }
    }

    function render(): void {
      const cancel: Action = { label: "Cancel", run: () => finish(null) };
      const pick = picks[side];

      if (!pick) {
        const canSkip = side === "outgoing" || found.outgoing != null;
        show(`Click a message ${OWNER[side]}`, problem, [
          cancel,
          ...(canSkip
            ? [
                {
                  label: side === "outgoing" ? "Skip" : "Save without these",
                  run: side === "outgoing" ? () => goTo("incoming") : save,
                },
              ]
            : []),
        ]);
        return;
      }

      const sizes: Action[] = [
        { label: "Smaller", run: shrink, disabled: !smaller(pick.message, pick.target) },
        { label: "Larger", run: grow, disabled: !larger(pick.message) },
      ];
      if (looksIdentical()) {
        show(
          "These can't be told apart",
          "This site draws your messages and theirs the same way. You can use the Incoming character for all of them, or try another size.",
          [cancel, ...sizes, { label: "Use for all", run: useForAll, main: true }],
        );
        return;
      }
      const selection = found[side];
      if (!selection) {
        show(
          "Nothing in common found",
          "Try another size, or click a different message.",
          [cancel, ...sizes],
        );
        return;
      }
      const count = selection.matches.length;
      show(
        `Found ${count} ${count === 1 ? "message" : "messages"} ${OWNER[side]}`,
        problem || "Outlines too big or too small? Adjust them, or click another message.",
        [
          cancel,
          ...sizes,
          { label: side === "outgoing" ? "Next" : "Save", run: confirm, main: true },
        ],
      );
    }

    /** Outlines follow their messages while the page scrolls. */
    function draw(): void {
      const wanted: Array<{ element: HTMLElement; side: MessageRole; kind: string }> = [];
      for (const role of ["outgoing", "incoming"] as const) {
        const elements = found[role]?.matches ?? (picks[role] ? [picks[role].message] : []);
        for (const element of elements) wanted.push({ element, side: role, kind: "match" });
      }
      if (hovered) wanted.push({ element: hovered, side, kind: "hover" });

      let used = 0;
      for (const { element, side: role, kind } of wanted) {
        const rect = element.getBoundingClientRect();
        const onScreen = rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
        if (!onScreen || used === MAX_OUTLINES) continue;
        const box = (outlines.children[used] ??
          outlines.appendChild(document.createElement("div"))) as HTMLElement;
        used += 1;
        box.className = "outline";
        box.dataset.side = role;
        box.dataset.kind = kind;
        box.style.transform = `translate(${rect.left - 4}px, ${rect.top - 4}px)`;
        box.style.width = `${rect.width + 8}px`;
        box.style.height = `${rect.height + 8}px`;
      }
      while (outlines.children.length > used) outlines.lastElementChild!.remove();
      frame = requestAnimationFrame(draw);
    }

    function onPointer(event: Event): void {
      if (isOurs(event)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.type === "click" && event.target instanceof HTMLElement) pickAt(event.target);
      else if (event.type === "click" && event.target instanceof Element) {
        const parent = event.target.closest<HTMLElement>("div, p, span, li");
        if (parent) pickAt(parent);
      }
    }

    function onMove(event: Event): void {
      if (event.target === pointedAt) return;
      pointedAt = event.target;
      hovered =
        !isOurs(event) && event.target instanceof HTMLElement ? snapToMessage(event.target) : null;
    }

    function onKey(event: KeyboardEvent): void {
      const onButton = isOurs(event) && root.activeElement instanceof HTMLButtonElement;
      const run: Record<string, () => void> = {
        Escape: () => finish(null),
        ArrowUp: grow,
        ArrowDown: shrink,
      };
      // Enter on a focused button presses that button.
      if (!onButton) run.Enter = confirm;
      const action = run[event.key];
      if (!action || event.isComposing) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      action();
    }

    for (const type of BLOCKED) {
      window.addEventListener(type, onPointer, { capture: true, passive: false });
    }
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("keydown", onKey, true);
    document.documentElement.append(host);
    render();
    draw();
  });
}
