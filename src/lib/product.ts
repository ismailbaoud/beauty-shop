import { HEX_COLOR } from './color';
import { giveIds, hasTwins, isId } from './ids';
import { isEmpty, parseText, type Text } from './lang';
import { parsePrice } from './money';

export type ProductOption = { id: string; name: Text; hex: string };

export type ProductInput = {
  name: Text;
  description: Text;
  category: string;
  priceCents: number;
  shade: string;
  options: ProductOption[];
  photos: string[];
  soldOut: boolean;
};

export type PublicProduct = ProductInput & { id: string };

export const LIMITS = { name: 80, description: 1000, optionName: 40, options: 12, photos: 6 } as const;

const PHOTO_URL = /^\/(?:photos\/[0-9a-f-]{36}\.(?:webp|jpg|png)|samples\/[a-z0-9-]+\.svg)$/;

type Parsed = { ok: true; value: ProductInput } | { ok: false; errors: Record<string, string> };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const cleanText = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

function parseOptions(value: unknown): ProductOption[] | null {
  if (!Array.isArray(value) || value.length > LIMITS.options) return null;
  const options: ProductOption[] = [];
  for (const item of value) {
    if (!isRecord(item)) return null;
    const name = parseText(item.name, LIMITS.optionName);
    const hex = cleanText(item.hex).toUpperCase();
    const id = item.id ?? '';
    if (!name || isEmpty(name) || !HEX_COLOR.test(hex) || (id !== '' && !isId(id))) return null;
    if (id !== '' && options.some((option) => option.id === id)) return null;
    options.push({ id, name, hex });
  }
  return hasTwins(options) ? null : giveIds(options, 'shade');
}

/** Checks a product sent by the admin page. Errors are keyed by form field. */
export function parseProductInput(data: unknown, categoryIds: readonly string[]): Parsed {
  if (!isRecord(data)) return { ok: false, errors: { form: 'The product could not be read. Try again.' } };

  const errors: Record<string, string> = {};
  const name = parseText(data.name, LIMITS.name);
  const description = parseText(data.description, LIMITS.description);
  const category = cleanText(data.category);
  const priceCents = parsePrice(cleanText(data.price));
  const shade = cleanText(data.shade).toUpperCase();
  const options = parseOptions(data.options);
  const photos = Array.isArray(data.photos) ? data.photos : null;

  if (!name || isEmpty(name)) errors.name = `Enter a name of up to ${LIMITS.name} characters, in at least one language.`;
  if (!description)
    errors.description = `Keep the description under ${LIMITS.description} characters.`;
  if (!categoryIds.includes(category)) errors.category = 'Choose a category.';
  if (priceCents === null) errors.price = 'Enter a price such as 180 or 349.50.';
  if (!HEX_COLOR.test(shade)) errors.shade = 'Choose a background colour.';
  if (!options) errors.options = 'Give each shade its own name in at least one language, and remove empty ones.';
  if (!photos || photos.length > LIMITS.photos || !photos.every((url) => typeof url === 'string' && PHOTO_URL.test(url)))
    errors.photos = `Add up to ${LIMITS.photos} photos from this page.`;

  if (Object.keys(errors).length > 0 || !name || !description || priceCents === null || !options || !photos)
    return { ok: false, errors };
  return {
    ok: true,
    value: { name, description, category, priceCents, shade, options, photos, soldOut: data.soldOut === true },
  };
}
