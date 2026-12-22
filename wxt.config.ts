import { defineConfig } from 'wxt';

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    // Only storage is needed for settings; site access comes from content script matches.
    permissions: ['storage'],
  },
});
