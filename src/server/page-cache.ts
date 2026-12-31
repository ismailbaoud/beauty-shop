import type { APIContext } from 'astro';

type Cache = APIContext['cache'];

const TAG = 'shop';

/** Lets Cloudflare answer with a stored copy instead of building the page for every visitor. */
export const storePage = (cache: Cache): void => cache.set({ maxAge: 600, swr: 3600, tags: [TAG] });

/** Drops the stored copies, so a change shows at once. */
export async function refreshPages(cache: Cache): Promise<void> {
  try {
    await cache.invalidate({ tags: [TAG] });
  } catch (error) {
    // The change is saved either way; the copies run out by themselves.
    console.error('Stored pages were not refreshed', error);
  }
}
