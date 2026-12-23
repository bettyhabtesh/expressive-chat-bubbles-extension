import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { getBubbleStyle, listBubbleStyles } from "@/src/bubbles/themes/registry";
import type { BubbleSide } from "@/src/bubbles/types";
import {
  getSettings,
  saveSettings,
  subscribeSettings,
  type ExtensionSettings,
} from "@/src/settings/storage";
import { SUPPORTED_SITES } from "@/src/sites";
import { Bubble, Fit } from "./Bubble";
import "./App.css";

const styles = listBubbleStyles();

const THEME_KEY = { incoming: "incomingTheme", outgoing: "outgoingTheme" } as const;

/** Ordered top to bottom, like the conversation. */
const SIDES: { side: BubbleSide; label: string; sample: string }[] = [
  { side: "outgoing", label: "You", sample: "Any plans for Saturday?" },
  { side: "incoming", label: "Incoming", sample: "A picnic, if it stays sunny!" },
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
        {SIDES.map(({ side, label, sample }) => {
          const style = getBubbleStyle(settings[THEME_KEY[side]])!;
          return (
            <button
              key={side}
              type="button"
              className={`line line-${side}`}
              disabled={!on}
              aria-label={`Change the ${label} bubble, now ${style.name}`}
              aria-pressed={editing === side}
              onClick={() => onEdit(side)}
            >
              {on ? (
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

function App() {
  const [settings, setSettings] = useState<ExtensionSettings | null>(null);
  const [editing, setEditing] = useState<BubbleSide>("outgoing");
  const tabs = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    void getSettings().then((value) => {
      if (alive) setSettings(value);
    });
    const unsubscribe = subscribeSettings((value) => {
      if (alive) setSettings(value);
    });
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  if (!settings) return <main className="popup" aria-busy="true" />;

  const anySiteOn = SUPPORTED_SITES.some((site) => settings.sites[site.id]);
  const on = settings.enabled && anySiteOn;
  const selectedId = settings[THEME_KEY[editing]];

  const update = (patch: Partial<ExtensionSettings>) => {
    setSettings({ ...settings, ...patch });
    void saveSettings(patch);
  };

  const toggleEnabled = (next: boolean) => {
    if (!next) {
      update({ enabled: false });
      return;
    }
    if (anySiteOn) {
      update({ enabled: true });
      return;
    }
    const sites = Object.fromEntries(
      SUPPORTED_SITES.map((site) => [site.id, true]),
    );
    update({ enabled: true, sites });
  };

  const toggleSite = (siteId: string) =>
    update({
      sites: { ...settings.sites, [siteId]: !settings.sites[siteId] },
    });

  const pick = (id: string) => update({ [THEME_KEY[editing]]: id });

  return (
    <main className={`popup${on ? "" : " is-off"}`}>
      <header className="bar">
        <h1>Chat bubbles</h1>
        <label className="switch">
          <span>{settings.enabled ? "On" : "Off"}</span>
          <input
            type="checkbox"
            role="switch"
            aria-label="Show character bubbles"
            checked={settings.enabled}
            onChange={(event) => toggleEnabled(event.target.checked)}
          />
          <span className="switch-track" aria-hidden="true" />
        </label>
      </header>

      <Conversation settings={settings} on={on} editing={editing} onEdit={setEditing} />

      <div className="sites" role="group" aria-label="Sites">
        {SUPPORTED_SITES.map((site) => {
          const active = Boolean(settings.sites[site.id]);
          return (
            <button
              key={site.id}
              type="button"
              className="site"
              aria-pressed={active}
              disabled={!settings.enabled}
              onClick={() => toggleSite(site.id)}
            >
              {site.name}
            </button>
          );
        })}
      </div>

      <div
        ref={tabs}
        className="tabs"
        data-side={editing}
        role="radiogroup"
        aria-label="Whose bubble to change"
      >
        {TABS.map(({ side, label }, index) => (
          <button
            key={side}
            type="button"
            role="radio"
            aria-checked={editing === side}
            tabIndex={editing === side ? 0 : -1}
            disabled={!on}
            onClick={() => setEditing(side)}
            onKeyDown={(event) => {
              const next = nextIndex(event, index, TABS.length, 1);
              if (next == null) return;
              setEditing(TABS[next]!.side);
              tabs.current?.querySelectorAll("button")[next]?.focus();
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div ref={grid} className="grid" role="radiogroup" aria-label="Character">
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
              disabled={!on}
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
    </main>
  );
}

export default App;
