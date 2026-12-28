import responsiveImages from './scripts/responsive-images.mjs';
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://lubny-ukg.co.ua',
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'ignore',
  session: false,
  integrations: [responsiveImages(), sitemap({
    filter: url => !/^\/(?:admin|api|appeal-success|yaroslav|404)(?:\/|$)/.test(new URL(url).pathname),
  })],
  adapter: cloudflare({
    imageService: 'compile',
    prerenderEnvironment: 'node',
  }),
});
