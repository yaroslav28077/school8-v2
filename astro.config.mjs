import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://lubny-ukg.co.ua',
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'ignore',
  session: false,
  integrations: [sitemap({ filter: url => !new URL(url).pathname.startsWith('/admin/') })],
  adapter: cloudflare({
    imageService: 'compile',
    prerenderEnvironment: 'node',
  }),
});
