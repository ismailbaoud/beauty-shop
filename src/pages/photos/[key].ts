import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { photoMime } from '../../lib/photo-type';
import { storePage } from '../../server/page-cache';

export const GET: APIRoute = async ({ params, cache }) => {
  const key = params.key ?? '';
  const mime = photoMime(key);
  const photo = mime && (await env.PHOTOS.get(key, 'stream'));
  if (!photo) return new Response('Photo not found', { status: 404 });

  storePage(cache);
  return new Response(photo, {
    headers: {
      'Content-Type': mime,
      // Every upload gets a new name, so a photo never changes under its address.
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
