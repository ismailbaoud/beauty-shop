import type { Text } from './lang';

/** The readable part of an address, from the first language written in Latin letters. */
export function slugify({ fr, en, ar }: Text, fallback: string): string {
  for (const text of [fr, en, ar]) {
    const slug = text
      .replace(/[œŒ]/g, 'oe')
      .replace(/[æÆ]/g, 'ae')
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 60)
      .replace(/^-+|-+$/g, '');
    if (slug) return slug;
  }
  return fallback;
}

export const isId = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9-]{1,70}$/.test(value);

/** Gives new entries an id and leaves the others alone, so a renamed entry stays the same one. */
export function giveIds<T extends { id: string; name: Text }>(items: readonly T[], fallback: string): T[] {
  const taken = new Set(items.map(({ id }) => id).filter(Boolean));
  return items.map((item) => {
    if (item.id) return item;
    const base = slugify(item.name, fallback);
    let id = base;
    for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
    taken.add(id);
    return { ...item, id };
  });
}

/** Two entries that read the same in one language cannot be told apart. */
export function hasTwins(items: readonly { name: Text }[]): boolean {
  return (['fr', 'ar', 'en'] as const).some((lang) => {
    const names = items.map(({ name }) => name[lang].toLowerCase()).filter(Boolean);
    return new Set(names).size < names.length;
  });
}
