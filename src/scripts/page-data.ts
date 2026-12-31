import type { PublicProduct } from '../lib/product';
import { find } from './dom';

export type Buyable = Pick<PublicProduct, 'id' | 'name' | 'options' | 'priceCents' | 'photos'>;

/** What the server hands to the scripts of this page. */
export type PageData = { shopName: string; whatsappNumber: string; products: Buyable[] };

export const pageData: PageData = JSON.parse(
  find('#page-data')?.textContent || '{"shopName":"","whatsappNumber":"","products":[]}',
);
