import type { Text } from '../../lib/lang';
import type { ProductOption, PublicProduct } from '../../lib/product';
import type { Settings } from '../../lib/settings';

/** What the form holds: like a product, but with the price as typed. */
export type Draft = {
  name: Text;
  description: Text;
  category: string;
  price: string;
  shade: string;
  options: ProductOption[];
  photos: string[];
  soldOut: boolean;
};

/** Problems the form can show next to a field. */
export class FieldErrors extends Error {
  constructor(readonly fields: Record<string, string>) {
    super('Some fields need another look.');
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/admin/${path}`, init).catch(() => {
    throw new Error('No connection to the shop. Check your internet and try again.');
  });
  if (response.status === 401) {
    location.assign('/admin/login');
    throw new Error('Sign in again to continue.');
  }
  const body = (await response.json().catch(() => ({}))) as { errors?: Record<string, string>; message?: string };
  if (body.errors) throw new FieldErrors(body.errors);
  if (!response.ok) throw new Error(body.message ?? 'The shop did not answer properly. Try again.');
  return body as T;
}

const send = (method: string, data: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
});

export const fetchProducts = (): Promise<PublicProduct[]> => call('products');

export const fetchSettings = (): Promise<Settings> => call('settings');

export const saveSettings = (settings: Settings): Promise<Settings> => call('settings', send('PUT', settings));

export const saveProduct = (id: string | null, draft: Draft): Promise<PublicProduct> =>
  id === null ? call('products', send('POST', draft)) : call(`products/${encodeURIComponent(id)}`, send('PUT', draft));

export const removeProduct = (id: string): Promise<unknown> =>
  call(`products/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const uploadPhoto = async (photo: Blob): Promise<string> =>
  (await call<{ url: string }>('photos', { method: 'POST', headers: { 'Content-Type': photo.type }, body: photo })).url;

export const signOut = (): Promise<unknown> => call('logout', { method: 'POST' });

export const toDraft = (product: PublicProduct): Draft => ({
  name: product.name,
  description: product.description,
  category: product.category,
  price: String(product.priceCents / 100),
  shade: product.shade,
  options: product.options,
  photos: product.photos,
  soldOut: product.soldOut,
});
