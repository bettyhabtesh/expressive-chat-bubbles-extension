import { defineConfig } from 'wxt';
import { ALL_SITES } from './src/adapters/matches';

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    // Shown in the browser's permission dialog, so it must be recognizable.
    name: 'Expressive Chat Bubbles',
    description: 'Character-themed chat bubbles for the messaging and AI chat sites you use.',
    // `scripting` runs the page detector on sites the user has allowed.
    // `activeTab` lets the popup see which site it was opened on.
    permissions: ['storage', 'scripting', 'activeTab'],
    // Never granted at install; the popup asks for it on a click.
    optional_host_permissions: [ALL_SITES],
  },
});
