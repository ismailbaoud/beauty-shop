import type { APIRoute } from 'astro';
import { parseProductInput } from '../../../../lib/product';
import { refreshPages } from '../../../../server/page-cache';
import { createProduct, listProducts } from '../../../../server/products';
import { readJson, reply } from '../../../../server/reply';
import { getSettings } from '../../../../server/settings';

export const GET: APIRoute = async () => reply(await listProducts());

export const POST: APIRoute = async ({ request, cache }) => {
  const { categories } = await getSettings();
  const parsed = parseProductInput(await readJson(request), categories.map(({ id }) => id));
  if (!parsed.ok) return reply({ errors: parsed.errors }, 422);
  const product = await createProduct(parsed.value);
  await refreshPages(cache);
  return reply(product, 201);
};
