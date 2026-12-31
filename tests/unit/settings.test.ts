import { describe, expect, it } from 'vitest';
import { STARTING_SETTINGS } from '../../src/config/shop';
import { categoryName, parseSettings } from '../../src/lib/settings';
import { parseWhatsappNumber, whatsappUrl } from '../../src/lib/whatsapp';

describe('parseWhatsappNumber', () => {
  it.each([
    ['0612345678', '212612345678'],
    ['06 12 34 56 78', '212612345678'],
    ['07-12-34-56-78', '212712345678'],
    ['612345678', '212612345678'],
    ['+212 6 12 34 56 78', '212612345678'],
    ['+212 (0) 6 12 34 56 78', '212612345678'],
    ['00212612345678', '212612345678'],
    ['212612345678', '212612345678'],
    ['٠٦١٢٣٤٥٦٧٨', '212612345678'],
    ['+33 6 12 34 56 78', '33612345678'],
    ['+352 621 000 000', '352621000000'],
  ])('reads %j as %s', (text, number) => {
    expect(parseWhatsappNumber(text)).toBe(number);
  });

  it.each(['', '06 12', '0612345678901234', '+212 6 12', '+212 2 12 34 56 78', 'call me', '0000000000', '06 12 34 56 7a'])(
    'refuses %j',
    (text) => {
      expect(parseWhatsappNumber(text)).toBeNull();
    },
  );

  it('opens a chat with or without a message', () => {
    expect(whatsappUrl('212612345678')).toBe('https://wa.me/212612345678');
    expect(whatsappUrl('212612345678', 'a & b')).toBe('https://wa.me/212612345678?text=a%20%26%20b');
  });
});

describe('parseSettings', () => {
  const good = { ...STARTING_SETTINGS, name: ' Dar Zina ', whatsappNumber: '06 12 34 56 78' };

  it('accepts good settings', () => {
    expect(parseSettings(good)).toEqual({
      ok: true,
      value: { ...STARTING_SETTINGS, name: 'Dar Zina', whatsappNumber: '212612345678' },
    });
  });

  it('gives a new category a readable id of its own', () => {
    const added = [
      ...STARTING_SETTINGS.categories,
      { id: '', name: { fr: 'Parfums & soins', ar: '', en: '' } },
      { id: '', name: { fr: '', ar: 'عطور', en: '' } },
      { id: '', name: { fr: 'Bags', ar: '', en: '' } },
    ];
    const result = parseSettings({ ...good, categories: added });
    expect(result.ok && result.value.categories.slice(4).map(({ id }) => id)).toEqual(['parfums-soins', 'category', 'bags-2']);
  });

  const category = STARTING_SETTINGS.categories[0]!;
  it.each([
    ['name', { name: ' ' }],
    ['name', { name: 'x'.repeat(41) }],
    ['whatsappNumber', { whatsappNumber: '12' }],
    ['tagline', { tagline: { fr: 'x'.repeat(121) } }],
    ['categories', { categories: [] }],
    ['categories', { categories: [{ id: 'a', name: { fr: '', ar: '', en: '' } }] }],
    ['categories', { categories: [category, category] }],
    ['categories', { categories: [category, { id: 'other', name: category.name }] }],
    ['categories', { categories: [{ ...category, id: '../x' }] }],
    ['categories', { categories: [null] }],
  ])('points at %s when it is wrong', (field, change) => {
    const result = parseSettings({ ...good, ...change });
    expect(result.ok ? [] : Object.keys(result.errors)).toEqual([field]);
  });

  it.each([null, undefined, 'text', 4, []])('refuses %j without crashing', (data) => {
    expect(parseSettings(data).ok).toBe(false);
  });

  it('names a category in the page language', () => {
    expect(categoryName(STARTING_SETTINGS, 'bags', 'ar')).toBe('حقائب');
    expect(categoryName(STARTING_SETTINGS, 'gone', 'ar')).toBe('');
  });
});
