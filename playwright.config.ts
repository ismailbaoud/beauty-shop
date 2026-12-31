import { defineConfig, devices } from '@playwright/test';

const PORT = 4340;
// Normal pixel density: the layout is the same and the tests draw much faster.
const phone = { ...devices['Pixel 7'], browserName: 'chromium' as const, deviceScaleFactor: 1 };

export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/prepare.ts',
  fullyParallel: true,
  workers: 4,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, screenshot: 'only-on-failure', actionTimeout: 10_000 },
  webServer: {
    // The real build, on Cloudflare's own runtime, with its own database.
    command: `npm run db:local && npx astro build && npx astro preview --port ${PORT}`,
    env: { SHOP_STATE: '.cloudflare/test-state', CI: '1' },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 90_000,
  },
  // The shop is tested on every screen, the owner's pages on the three that differ most.
  projects: [
    { name: 'small phone', use: { ...phone, viewport: { width: 320, height: 568 } }, testIgnore: /admin/ },
    { name: 'phone', use: { ...phone, viewport: { width: 390, height: 844 } } },
    { name: 'phone sideways', use: { ...phone, viewport: { width: 844, height: 390 } }, testIgnore: /admin/ },
    { name: 'tablet', use: { ...phone, viewport: { width: 768, height: 1024 } }, testIgnore: /admin/ },
    { name: 'laptop', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    { name: 'firefox', use: { browserName: 'firefox', viewport: { width: 1024, height: 768 } } },
  ],
});
