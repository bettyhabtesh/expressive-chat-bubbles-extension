import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { getBubbleStyle, listBubbleStyles } from "@/src/bubbles/themes/registry";
import type { BubbleSide } from "@/src/bubbles/types";
import {
  getSettings,
  saveSettings,
  subscribeSettings,
  type ExtensionSettings,
} from "@/src/settings/storage";
import { hasUniversalAccess, onUniversalAccessChange, requestUniversalAccess } from "@/src/access";
import { removeRule } from "@/src/picker/rules";
import { Bubble, Fit } from "./Bubble";
import { getCurrentSite, startPicking, type CurrentSite } from "./site";
import "./App.css";

const styles = listBubbleStyles();

const ENABLED_KEY = { incoming: "incomingEnabled", outgoing: "outgoingEnabled" } as const;
const THEME_KEY = { incoming: "incomingTheme", outgoing: "outgoingTheme" } as const;

/** Ordered top to bottom, like the conversation. */
const SIDES: { side: BubbleSide; label: string; owner: string; sample: string }[] = [
  { side: "outgoing", label: "You", owner: "messages you send", sample: "Any plans for Saturday?" },
  { side: "incoming", label: "Incoming", owner: "messages you receive", sample: "A picnic, if it stays sunny!" },
];
/** Ordered left to right, matching where each bubble sits. */
const TABS = [SIDES[1]!, SIDES[0]!];

/** Arrow-key movement for a radio group; returns the index to select. */
function nextIndex(event: KeyboardEvent, index: number, count: number, columns: number) {
  const step: Record<string, number> = {
    ArrowRight: 1,
    ArrowLeft: -1,
    ArrowDown: columns,
    ArrowUp: -columns,
  };
  const delta = step[event.key];
  if (delta == null) return null;
  event.preventDefault();
  return (index + delta + count) % count;
}

function Conversation({
  settings,
  on,
  editing,
  onEdit,
}: {
  settings: ExtensionSettings;
  on: boolean;
  editing: BubbleSide;
  onEdit: (side: BubbleSide) => void;
}) {
  return (
    <div className="stage">
      <Fit fill>
        {SIDES.map(({ side, owner, sample }) => {
          const style = getBubbleStyle(settings[THEME_KEY[side]])!;
          return (
            <button
              key={side}
              type="button"
              className={`line line-${side}`}
              disabled={!on}
              aria-label={`Choose the character for ${owner}, now ${style.name}`}
              aria-pressed={editing === side}
              onClick={() => onEdit(side)}
            >
              {on && settings[ENABLED_KEY[side]] ? (
                <Bubble key={style.id} style={style} side={side} message={sample} />
              ) : (
                <span className="plain">{sample}</span>
              )}
            </button>
          );
        })}
      </Fit>
    </div>
  );
}

const SITE_TEXT: Record<CurrentSite["selection"], string> = {
  none: "Bubbles missing or misplaced here?",
  working: "Using the messages you picked here.",
  "not-found": "The messages you picked aren't on this page.",
};

/** The one row about websites: pick messages here, or allow every site. */
function SiteRow({
  site,
  everywhere,
  on,
  onRemove,
}: {
  site: CurrentSite | null;
  everywhere: boolean;
  on: boolean;
  onRemove: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const allowAll = () => void requestUniversalAccess();

  if (!site) {
    return (
      <section className="access">
        <p>
          To work on other chat sites, this needs access to all sites. Messages stay on
          your device.
        </p>
        <button type="button" className="access-main" disabled={!on} onClick={allowAll}>
          Allow
        </button>
      </section>
    );
  }

  const picked = site.selection !== "none";
  return (
    <section className="access">
      <div>
        <p role="status">
          {failed ? "Couldn't open the picker. Refresh the page and try again." : SITE_TEXT[site.selection]}
        </p>
        {picked ? (
          <button type="button" className="access-more" onClick={onRemove}>
            Remove
          </button>
        ) : (
          !everywhere && (
            <button type="button" className="access-more" disabled={!on} onClick={allowAll}>
              Allow all sites
            </button>
          )
        )}
      </div>
      <button
        type="button"
        className="access-main"
        disabled={!on}
        onClick={() => void startPicking(site).catch(() => setFailed(true))}
      >
        {picked ? "Pick again" : "Pick messages"}
      </button>
    </section>
  );
}

function App() {
  const [settings, setSettings] = useState<ExtensionSettings | null>(null);
  const [editing, setEditing] = useState<BubbleSide>("outgoing");
  // Assume access until we know, so the request never flashes up needlessly.
  const [everywhere, setEverywhere] = useState(true);
  // Undefined until known, so the layout does not jump on opening.
  const [site, setSite] = useState<CurrentSite | null | undefined>(undefined);
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    void getSettings().then((value) => {
      if (alive) setSettings(value);
    });
    void getCurrentSite().then((value) => {
      if (alive) setSite(value);
    });
    const unsubscribe = subscribeSettings((value) => {
      if (alive) setSettings(value);
    });
    const refreshAccess = () =>
      void hasUniversalAccess().then((value) => {
        if (alive) setEverywhere(value);
      });
    refreshAccess();
    const stopAccess = onUniversalAccessChange(refreshAccess);
    return () => {
      alive = false;
      unsubscribe();
      stopAccess();
    };
  }, []);

  if (!settings || site === undefined) return <main className="popup" aria-busy="true" />;

  const on = settings.enabled;
  const hasSiteRow = site !== null || !everywhere;
  const editingOn = on && settings[ENABLED_KEY[editing]];
  const selectedId = settings[THEME_KEY[editing]];

  const update = (patch: Partial<ExtensionSettings>) => {
    setSettings({ ...settings, ...patch });
    void saveSettings(patch);
  };

  const toggleSide = (side: BubbleSide, next: boolean) => {
    update({ [ENABLED_KEY[side]]: next });
    if (next) setEditing(side);
  };

  const pick = (id: string) => update({ [THEME_KEY[editing]]: id });

  return (
    <main className={`popup${on ? "" : " is-off"}${hasSiteRow ? " has-access" : ""}`}>
      <header className="bar">
        <h1>Chat bubbles</h1>
        <label className="switch">
          <span>{settings.enabled ? "On" : "Off"}</span>
          <input
            type="checkbox"
            role="switch"
            aria-label="Show character bubbles"
            checked={settings.enabled}
            onChange={(event) => update({ enabled: event.target.checked })}
          />
          <span className="switch-track" aria-hidden="true" />
        </label>
      </header>

      <Conversation settings={settings} on={on} editing={editing} onEdit={setEditing} />

      <div
        className="tabs"
        data-side={editing}
        role="group"
        aria-label="Whose bubbles"
      >
        {TABS.map(({ side, label, owner }) => (
          <div key={side} className="tab">
            <button
              type="button"
              aria-pressed={editing === side}
              aria-label={`Choose the character for ${owner}`}
              disabled={!on}
              onClick={() => setEditing(side)}
            >
              {label}
            </button>
            <label className="switch switch-small">
              <input
                type="checkbox"
                role="switch"
                aria-label={`Show bubbles on ${owner}`}
                checked={settings[ENABLED_KEY[side]]}
                disabled={!on}
                onChange={(event) => toggleSide(side, event.target.checked)}
              />
              <span className="switch-track" aria-hidden="true" />
            </label>
          </div>
        ))}
      </div>

      <div ref={grid} className={`grid${editingOn ? "" : " is-off"}`} role="radiogroup" aria-label="Character">
        {styles.map((style, index) => {
          const selected = style.id === selectedId;
          return (
            <button
              key={style.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={style.name}
              tabIndex={selected ? 0 : -1}
              disabled={!editingOn}
              className="tile"
              onClick={() => pick(style.id)}
              onKeyDown={(event) => {
                const next = nextIndex(event, index, styles.length, 3);
                if (next == null) return;
                pick(styles[next]!.id);
                grid.current?.querySelectorAll("button")[next]?.focus();
              }}
            >
              <Fit>
                <Bubble style={style} side="incoming" message="Hi" />
              </Fit>
              <span className="tile-name">{style.name}</span>
            </button>
          );
        })}
      </div>

      {hasSiteRow && (
        <SiteRow
          site={site}
          everywhere={everywhere}
          on={on}
          onRemove={() => {
            if (!site) return;
            void removeRule(site.hostname).then(() => setSite({ ...site, selection: "none" }));
          }}
        />
      )}
    </main>
  );
}

export default App;
