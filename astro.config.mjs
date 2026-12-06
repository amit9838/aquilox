// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';

// TEMPORARY: preview at https://amit9838.github.io/aquilox/ until aquilox.com points at Pages.
// Restore the custom-domain setup by removing `base` and bringing back public/CNAME.
export default defineConfig({
  site: 'https://aquilox.com',
  base: '/aquilox',
  integrations: [icon(), sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
});
