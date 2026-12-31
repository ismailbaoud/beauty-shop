import { env } from 'cloudflare:workers';
import { slugify } from '../lib/ids';
import type { ProductInput, PublicProduct } from '../lib/product';

type Row = {
  id: string;
  name: string;
  description: string;
  category: string;
  price_cents: number;
  shade: string;
  options: string;
  photos: string;
  sold_out: number;
};

const COLUMNS = 'id, name, description, category, price_cents, shade, options, photos, sold_out';

const toProduct = (row: Row): PublicProduct => ({
  id: row.id,
  name: JSON.parse(row.name),
  description: JSON.parse(row.description),
  category: row.category,
  priceCents: row.price_cents,
  shade: row.shade,
  options: JSON.parse(row.options),
  photos: JSON.parse(row.photos),
  soldOut: row.sold_out === 1,
});

const values = (input: ProductInput): (string | number)[] => [
  JSON.stringify(input.name),
  JSON.stringify(input.description),
  input.category,
  input.priceCents,
  input.shade,
  JSON.stringify(input.options),
  JSON.stringify(input.photos),
  input.soldOut ? 1 : 0,
];

const nowSeconds = (): number => Math.floor(Date.now() / 1000);

export async function listProducts(): Promise<PublicProduct[]> {
  const { results } = await env.DB.prepare(
    `SELECT ${COLUMNS} FROM products ORDER BY created_at DESC, id`,
  ).all<Row>();
  return results.map(toProduct);
}

export async function getProduct(id: string): Promise<PublicProduct | null> {
  const row = await env.DB.prepare(`SELECT ${COLUMNS} FROM products WHERE id = ?`).bind(id).first<Row>();
  return row && toProduct(row);
}

export async function getProducts(ids: readonly string[]): Promise<PublicProduct[]> {
  const { results } = await env.DB.prepare(
    `SELECT ${COLUMNS} FROM products WHERE id IN (SELECT value FROM json_each(?))`,
  )
    .bind(JSON.stringify(ids))
    .all<Row>();
  return results.map(toProduct);
}

/** Suggestions for a product page: the same category first, nothing sold out. */
export async function getRelated({ id, category }: PublicProduct, limit: number): Promise<PublicProduct[]> {
  const { results } = await env.DB.prepare(
    `SELECT ${COLUMNS} FROM products WHERE id != ? AND sold_out = 0
     ORDER BY category = ? DESC, created_at DESC LIMIT ?`,
  )
    .bind(id, category, limit)
    .all<Row>();
  return results.map(toProduct);
}

/** The categories that have at least one product. */
export async function getUsedCategories(): Promise<string[]> {
  const { results } = await env.DB.prepare('SELECT DISTINCT category FROM products').all<{ category: string }>();
  return results.map(({ category }) => category);
}

export async function createProduct(input: ProductInput): Promise<PublicProduct> {
  const slug = slugify(input.name, 'item');
  const now = nowSeconds();
  // The plain name first; a short random ending only when that address is taken.
  for (const id of [slug, `${slug}-${crypto.randomUUID().slice(0, 6)}`]) {
    const { meta } = await env.DB.prepare(
      `INSERT OR IGNORE INTO products (${COLUMNS}, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(id, ...values(input), now, now)
      .run();
    if (meta.changes === 1) return { id, ...input };
  }
  throw new Error(`Could not find a free address for "${slug}".`);
}

export async function updateProduct(id: string, input: ProductInput): Promise<PublicProduct | null> {
  const before = await getProduct(id);
  if (!before) return null;
  await env.DB.prepare(
    `UPDATE products SET name = ?, description = ?, category = ?, price_cents = ?, shade = ?, options = ?, photos = ?,
     sold_out = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(...values(input), nowSeconds(), id)
    .run();
  await deletePhotos(before.photos.filter((url) => !input.photos.includes(url)));
  return { id, ...input };
}

export async function deleteProduct(id: string): Promise<boolean> {
  const product = await getProduct(id);
  if (!product) return false;
  await env.DB.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
  await deletePhotos(product.photos);
  return true;
}

/** Removes uploaded photos. The drawn samples are part of the site and stay. */
async function deletePhotos(urls: readonly string[]): Promise<void> {
  const keys = urls.filter((url) => url.startsWith('/photos/')).map((url) => url.slice('/photos/'.length));
  await Promise.all(keys.map((key) => env.PHOTOS.delete(key)));
}
