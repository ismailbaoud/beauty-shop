import { bindings, defineConfig } from 'cf/config';

/** The live shop's database, made with "npm run db:create". */
const DATABASE_ID = 'fd6c1247-9e81-4b5b-b227-db323293a304';
/** Where uploaded photos are kept. */
const PHOTOS_ID = '9a8d38e9353f4183ab369a36e45d2712';

export default defineConfig({
  worker: {
    name: 'beauty-shop',
    compatibilityDate: '2026-12-01',
    workersDev: true,
    // Each published version keeps the passwords it was published with, so old ones must stay closed.
    previewUrls: false,
    observability: { enabled: true },
    env: {
      DB: bindings.d1({ id: DATABASE_ID }),
      PHOTOS: bindings.kv({ id: PHOTOS_ID }),
      ADMIN_PASSWORD: bindings.secret(),
      SESSION_SECRET: bindings.secret(),
    },
  },
});
