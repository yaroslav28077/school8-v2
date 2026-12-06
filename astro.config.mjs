import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://lubny-ukg.co.ua',
  output: 'static',
  trailingSlash: 'ignore',
  session: false,
  integrations: [sitemap()],
  adapter: cloudflare({
    imageService: 'compile',
    prerenderEnvironment: 'node',
  }),
});
