import { useEffect, useMemo, useState } from "react";
import { listBubbleStyles } from "@/src/bubbles/themes/registry";
import type { BubbleStyle } from "@/src/bubbles/types";
import {
  getSettings,
  saveSettings,
  subscribeSettings,
  type ExtensionSettings,
} from "@/src/settings/storage";
import "./App.css";

type SelectorKey = "outgoingTheme" | "incomingTheme";

const styles = listBubbleStyles();

function previewImage(style: BubbleStyle): string | undefined {
  return style.decorations.find((d) => d.src)?.src;
}

function ToggleRow({
  label,
  description,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={`ecb-toggle-row${disabled ? " is-disabled" : ""}`}>
      <span className="ecb-toggle-copy">
        <span className="ecb-toggle-label">{label}</span>
        <span className="ecb-toggle-desc">{description}</span>
      </span>
      <input
        type="checkbox"
        className="ecb-toggle-input"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="ecb-toggle-track" aria-hidden="true">
        <span className="ecb-toggle-thumb" />
      </span>
    </label>
  );
}

function CharacterPicker({
  title,
  subtitle,
  selectedId,
  disabled,
  onSelect,
}: {
  title: string;
  subtitle: string;
  selectedId: string;
  disabled: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <section className={`ecb-picker${disabled ? " is-disabled" : ""}`}>
      <div className="ecb-picker-head">
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      <div className="ecb-character-grid" role="radiogroup" aria-label={title}>
        {styles.map((style) => {
          const active = style.id === selectedId;
          const image = previewImage(style);
          return (
            <button
              key={style.id}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              className={`ecb-character-card${active ? " is-active" : ""}`}
              onClick={() => onSelect(style.id)}
              title={style.name}
            >
              <span
                className="ecb-character-art"
                style={{ backgroundColor: style.bubble.background }}
              >
                {image ? (
                  <img src={image} alt="" draggable={false} />
                ) : (
                  <span className="ecb-character-fallback">{style.name.slice(0, 1)}</span>
                )}
              </span>
              <span className="ecb-character-name">{style.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function App() {
  const [settings, setSettings] = useState<ExtensionSettings | null>(null);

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

  const current = useMemo(() => settings, [settings]);

  const update = (patch: Partial<ExtensionSettings>) => {
    setSettings((prev) => (prev ? { ...prev, ...patch } : prev));
    void saveSettings(patch);
  };

  const updateSite = (enabled: boolean) => {
    setSettings((prev) =>
      prev ? { ...prev, sites: { ...prev.sites, chatgpt: enabled } } : prev,
    );
    void saveSettings({ sites: { chatgpt: enabled } });
  };

  const selectTheme = (key: SelectorKey, id: string) => {
    update({ [key]: id } as Partial<ExtensionSettings>);
  };

  const siteEnabled = Boolean(current?.enabled && current?.sites.chatgpt);

  return (
    <main className="ecb-popup">
      <header className="ecb-header">
        <span className="ecb-badge" aria-hidden="true">✦</span>
        <div>
          <h1>Expressive Chat Bubbles</h1>
          <p>Pick a character for each side of the conversation.</p>
        </div>
      </header>

      {!current ? (
        <p className="ecb-loading">Loading settings…</p>
      ) : (
        <>
          <div className="ecb-switches">
            <ToggleRow
              label="Extension enabled"
              description="Master switch for all character decorations"
              checked={current.enabled}
              onChange={(enabled) => update({ enabled })}
            />
            <ToggleRow
              label="ChatGPT"
              description="Decorate messages on chatgpt.com"
              checked={Boolean(current.sites.chatgpt)}
              disabled={!current.enabled}
              onChange={updateSite}
            />
          </div>

          <CharacterPicker
            title="Your messages"
            subtitle="Outgoing character"
            selectedId={current.outgoingTheme}
            disabled={!siteEnabled}
            onSelect={(id) => selectTheme("outgoingTheme", id)}
          />

          <CharacterPicker
            title="ChatGPT responses"
            subtitle="Incoming character"
            selectedId={current.incomingTheme}
            disabled={!siteEnabled}
            onSelect={(id) => selectTheme("incomingTheme", id)}
          />

          <p className="ecb-footer">Settings save automatically.</p>
        </>
      )}
    </main>
  );
}

export default App;
