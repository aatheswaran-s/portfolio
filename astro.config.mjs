// @ts-check
import { defineConfig } from 'astro/config';
import icon from 'astro-icon';

export default defineConfig({
  // TODO(phase 5): replace with the real domain once it's bought.
  site: 'https://aatheswaran.dev',
  trailingSlash: 'never',
  integrations: [icon()],
  build: {
    // Keep CSS in external files so the CSP can stay strict (no inline styles).
    inlineStylesheets: 'never',
  },
});
