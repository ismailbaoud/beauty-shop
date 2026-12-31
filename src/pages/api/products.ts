import type { APIRoute } from 'astro';
import { getProducts } from '../../server/products';
import { reply } from '../../server/reply';

/** Current price and stock for the products in a bag: /api/products?ids=a,b */
export const GET: APIRoute = async ({ url }) => {
  const ids = (url.searchParams.get('ids') ?? '').split(',').filter(Boolean).slice(0, 100);
  return reply(ids.length > 0 ? await getProducts(ids) : []);
};
