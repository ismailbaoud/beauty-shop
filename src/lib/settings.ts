import { giveIds, hasTwins, isId } from './ids';
import { isEmpty, parseText, pick, type Lang, type Text } from './lang';
import { parseWhatsappNumber } from './whatsapp';

export type Category = { id: string; name: Text };

export type Settings = {
  name: string;
  tagline: Text;
  /** Country code first, digits only. Empty until the owner adds it. */
  whatsappNumber: string;
  categories: Category[];
};

export const SETTINGS_LIMITS = { name: 40, tagline: 120, categoryName: 30, categories: 12 } as const;

type Parsed = { ok: true; value: Settings } | { ok: false; errors: Record<string, string> };

function parseCategories(value: unknown): Category[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > SETTINGS_LIMITS.categories) return null;
  const categories: Category[] = [];
  for (const item of value as { id?: unknown; name?: unknown }[]) {
    const name = parseText(item?.name, SETTINGS_LIMITS.categoryName);
    const id = item?.id ?? '';
    if (!name || isEmpty(name) || (id !== '' && !isId(id))) return null;
    if (id !== '' && categories.some((category) => category.id === id)) return null;
    categories.push({ id, name });
  }
  return hasTwins(categories) ? null : giveIds(categories, 'category');
}

/** Checks settings sent by the admin page. Errors are keyed by form field. */
export function parseSettings(data: unknown): Parsed {
  if (typeof data !== 'object' || data === null) return { ok: false, errors: { form: 'The settings could not be read. Try again.' } };

  const input = data as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const tagline = parseText(input.tagline, SETTINGS_LIMITS.tagline);
  const whatsappNumber = typeof input.whatsappNumber === 'string' ? parseWhatsappNumber(input.whatsappNumber) : null;
  const categories = parseCategories(input.categories);

  if (!name || name.length > SETTINGS_LIMITS.name) errors.name = `Enter a shop name of up to ${SETTINGS_LIMITS.name} characters.`;
  if (whatsappNumber === null) errors.whatsappNumber = 'Enter the full number, such as 06 12 34 56 78 or +212 6 12 34 56 78.';
  if (!tagline) errors.tagline = `Keep the tagline under ${SETTINGS_LIMITS.tagline} characters.`;
  if (!categories)
    errors.categories = `Keep 1 to ${SETTINGS_LIMITS.categories} categories, each with its own name of up to ${SETTINGS_LIMITS.categoryName} characters.`;

  if (!tagline || whatsappNumber === null || !categories || errors.name) return { ok: false, errors };
  return { ok: true, value: { name, tagline, whatsappNumber, categories } };
}

export function categoryName({ categories }: Settings, id: string, lang: Lang): string {
  const category = categories.find((other) => other.id === id);
  return category ? pick(category.name, lang) : '';
}
