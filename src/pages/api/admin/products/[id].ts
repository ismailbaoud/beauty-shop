import type { APIRoute } from 'astro';
import { parseProductInput } from '../../../../lib/product';
import { refreshPages } from '../../../../server/page-cache';
import { deleteProduct, updateProduct } from '../../../../server/products';
import { readJson, refuse, reply } from '../../../../server/reply';
import { getSettings } from '../../../../server/settings';

const GONE = 'This product was already deleted.';

export const PUT: APIRoute = async ({ params, request, cache }) => {
  const { categories } = await getSettings();
  const parsed = parseProductInput(await readJson(request), categories.map(({ id }) => id));
  if (!parsed.ok) return reply({ errors: parsed.errors }, 422);
  const product = await updateProduct(params.id ?? '', parsed.value);
  if (!product) return refuse(GONE, 404);
  await refreshPages(cache);
  return reply(product);
};

export const DELETE: APIRoute = async ({ params, cache }) => {
  if (!(await deleteProduct(params.id ?? ''))) return refuse(GONE, 404);
  await refreshPages(cache);
  return reply({ ok: true });
};
