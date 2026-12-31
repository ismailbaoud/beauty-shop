import cloudflare from '@astrojs/cloudflare';
import { cacheCloudflare } from '@astrojs/cloudflare/cache';
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';

/** The browser tests keep their data apart, so they never touch the products you try out. */
const state = process.env.SHOP_STATE;

export default defineConfig({
  output: 'server',
  adapter: cloudflare({ imageService: 'passthrough', persistState: state ? { path: state } : true }),
  // The bag loads itself on first use, outside Astro, so live reload must leave it alone.
  integrations: [react({ exclude: ['**/components/bag/**'] })],
  // The shop signs its own login cookie and serves photos as they are,
  // so it needs neither a session store nor an image service.
  session: false,
  // Stored pages cost no processing time, which keeps the shop inside the free plan.
  cache: { provider: cacheCloudflare() },
  prefetch: { prefetchAll: false, defaultStrategy: 'tap' },
  devToolbar: { enabled: false },
});
