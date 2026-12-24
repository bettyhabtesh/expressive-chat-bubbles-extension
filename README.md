# 💬 Expressive Chat Bubbles

**Make every conversation a little more expressive.**

Expressive Chat Bubbles is a Chrome extension that transforms ordinary chat messages into expressive, character-themed bubbles. It brings personality and visual creativity to everyday conversations by allowing users to customize how incoming and outgoing messages look.

Whether you're chatting with an AI assistant or using a messaging platform, the goal is to make conversations feel more personal, playful, and visually engaging.

## ✨ Features

- **Character-Based Bubble Themes** – Give your messages personality with a collection of built-in character-inspired designs.
- **Incoming & Outgoing Customization** – Customize the appearance of both received and sent messages.
- **Separate Switches** – Turn bubbles on or off for everything, for your messages only, or for incoming messages only.
- **Pick Messages Yourself** – If a site isn't recognized, click one message you sent and one you received. The extension finds the rest and remembers your choice for that site.
- **Multiple Bubble Styles** – Switch between different visual themes to find your preferred look.
- **Live Theme Switching** – Change your bubble appearance without changing the actual message content.
- **Persistent Preferences** – Your selected settings are saved locally and retained between sessions.
- **Lightweight Integration** – Designed to enhance existing conversations without replacing their underlying functionality.
- **Original Message Preservation** – Messages remain intact; only their visual presentation changes.

## 🎨 Built-in Characters

The extension includes a collection of expressive character-inspired designs:

| Character | Description |
|---|---|
| 🐷 Chombe | A cute pig-inspired bubble |
| 🫒 Bubu | A playful character with an earthy aesthetic |
| 🐥 Sunny | A cheerful chick-inspired design |
| 🦊 Pox | A cute fox-inspired bubble |
| 🎀 Mimi Shy | A soft, shy character-inspired design |
| 🍄 Mario | A playful character design |
| 🧸 Fro | A distinctive character-inspired design |
| 👑 Drama Queen | A dramatic character-inspired design |
| 💅 Glam Diva | A glamorous character-inspired design |

*The available designs and themes may evolve as development continues.*

## 🛠️ Tech Stack

- **React 19** – User interface
- **TypeScript** – Type safety
- **WXT** – Browser extension development framework
- **Manifest V3** – Chrome extension architecture
- **CSS** – Bubble styling and character decorations
- **Chrome Storage API** – Local settings persistence
- **Shadow DOM** – Style isolation from host websites
- **MutationObserver** – Detecting dynamically rendered messages

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- Google Chrome
- Git

### Installation

Clone the repository:

```bash
git clone https://github.com/bettyhabtesh/expressive-chat-bubbles-extension.git
```

Navigate into the project:

```bash
cd expressive-chat-bubbles-extension
```

Install dependencies:

```bash
npm install
```

### Development

Start the WXT development environment:

```bash
npm run dev
```

### Build

Generate the production extension:

```bash
npm run build
```

### Load into Chrome

1. Open `chrome://extensions/`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select the generated Chrome extension directory inside `.output/`.
5. Open a supported website and try the extension.
6. On other chat sites, open the popup and click **Pick messages** for that one site, or **Allow all sites** to have chats detected automatically.

After rebuilding, reload the extension on that page and refresh any open chat tabs.

## 🏗️ Project Architecture

The extension is designed around a modular architecture:

- **Popup UI:** Controls the extension and provides access to available themes.
- **Content Scripts:** Connect the extension to supported websites.
- **Site Adapters:** Identify incoming and outgoing messages on individual platforms. A dedicated adapter always takes priority.
- **Generic Adapter:** Recognizes conversations on other sites, and does nothing when it is not confident.
- **Message Picker:** Lets you point out messages on a page, and turns them into selectors saved for that site.
- **Page Detector:** A small script that looks for a conversation on sites you have allowed, and loads the bubble engine only when it finds one.
- **Bubble Renderer:** Applies character designs and visual decorations.
- **Theme System:** Manages built-in bubble styles and their decoration configurations.
- **Storage:** Saves user preferences locally.

### Adding a platform

1. Create `src/adapters/<platform>/` with a `SiteAdapter` that calls `registerAdapter`.
2. Import it in `src/adapters/index.ts`.
3. Add its addresses to `DEDICATED_MATCHES` in `src/adapters/matches.ts`.

The bubble engine, themes, settings and popup need no changes.

## 🌐 Platform Support

| Platform | Support |
|---|---|
| ChatGPT, Claude, Gemini | Dedicated adapter |
| Telegram Web (K and A) | Dedicated adapter, text messages |
| Other chat sites | Pick messages yourself, or generic detection after you allow access to all sites. Both are best effort. |

WhatsApp Web, Discord, Messenger, Slack, Microsoft Copilot and Perplexity have no dedicated adapter yet. The picker cannot reach chats inside embedded frames, and cannot separate your messages from others' where a site draws both the same way.

## 🔒 Privacy

Expressive Chat Bubbles is designed with local-first functionality in mind.

- No account registration is required.
- User preferences are stored locally.
- The extension is intended to modify message presentation, not collect conversation content.
- Access to other websites is optional, and requested only when you ask for it in the popup. Picking messages needs access to that one site only.
- For picked messages, only the site's address and page selectors are saved on your device, never message text.
- No backend service is required for its core functionality.

## 📌 Project Status

<badge>In Development</badge>

Expressive Chat Bubbles is actively being developed. The current focus is improving message detection, bubble rendering, theme consistency, and compatibility with dynamically rendered chat interfaces.

Some visual behaviors and website integrations are still being refined.

## 🤝 Contributing

Contributions, suggestions, and bug reports are welcome.

If you encounter a rendering issue or have an idea for improving the extension, feel free to open an issue or submit a pull request.

## 📄 License

MIT License.

---

**Expressive Chat Bubbles — Because conversations deserve a little personality. 💗**