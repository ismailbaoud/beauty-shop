import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { detectPhotoType, MAX_PHOTO_BYTES } from '../../../lib/photo-type';
import { refuse, reply } from '../../../server/reply';

export const POST: APIRoute = async ({ request }) => {
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_PHOTO_BYTES) return refuse('This photo is over 3 MB. Choose a smaller one.', 413);

  const extension = detectPhotoType(bytes);
  if (!extension) return refuse('This file is not a JPEG, PNG or WebP photo.', 415);

  const key = `${crypto.randomUUID()}.${extension}`;
  await env.PHOTOS.put(key, bytes);
  return reply({ url: `/photos/${key}` }, 201);
};
