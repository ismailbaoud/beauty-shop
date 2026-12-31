import { describe, expect, it } from 'vitest';
import { contrastWithWhite } from '../../src/lib/color';
import { HERO_SHADES } from '../../src/config/shop';
import { slugify } from '../../src/lib/ids';
import { parseProductInput } from '../../src/lib/product';

const CATEGORIES = ['makeup', 'bags'];
const text = (fr: string, ar = '', en = '') => ({ fr, ar, en });

const good = {
  name: { fr: 'Rouge mat', ar: ' أحمر مطفي ' },
  description: { fr: 'Tient jusqu’au soir.' },
  category: 'makeup',
  price: '18,50',
  shade: '#c4123f',
  options: [{ id: 'red', name: text('Rouge'), hex: '#C4123F' }],
  photos: ['/photos/0b9f8c1e-1111-4222-8333-444455556666.webp'],
  soldOut: false,
};

describe('parseProductInput', () => {
  it('accepts a complete product', () => {
    expect(parseProductInput(good, CATEGORIES)).toEqual({
      ok: true,
      value: {
        name: text('Rouge mat', 'أحمر مطفي'),
        description: text('Tient jusqu’au soir.'),
        category: 'makeup',
        priceCents: 1850,
        shade: '#C4123F',
        options: [{ id: 'red', name: text('Rouge'), hex: '#C4123F' }],
        photos: ['/photos/0b9f8c1e-1111-4222-8333-444455556666.webp'],
        soldOut: false,
      },
    });
  });

  it('gives new shades an id and keeps the ids of renamed ones', () => {
    const options = [
      { id: 'red', name: text('Rouge vif'), hex: '#C4123F' },
      { name: text('Rose pâle'), hex: '#F6C3CD' },
      { id: '', name: text('', 'أسود'), hex: '#000000' },
      { id: '', name: text('Red'), hex: '#FF0000' },
    ];
    const result = parseProductInput({ ...good, options }, CATEGORIES);
    expect(result.ok && result.value.options.map(({ id }) => id)).toEqual(['red', 'rose-pale', 'shade', 'red-2']);
  });

  it.each([
    ['name', { name: text('   ') }],
    ['name', { name: 'Rouge' }],
    ['name', { name: text('x'.repeat(81)) }],
    ['description', { description: text('x'.repeat(1001)) }],
    ['category', { category: 'shoes' }],
    ['price', { price: 'free' }],
    ['shade', { shade: 'red' }],
    ['photos', { photos: ['https://example.com/a.jpg'] }],
    ['photos', { photos: ['/photos/../secret'] }],
    ['options', { options: [{ name: text(''), hex: '#C4123F' }] }],
    ['options', { options: [{ name: text('Red'), hex: '#C4123F' }, { name: text('red'), hex: '#C4123F' }] }],
    ['options', { options: [{ id: '<b>', name: text('Red'), hex: '#C4123F' }] }],
  ])('points at %s when it is wrong', (field, change) => {
    const result = parseProductInput({ ...good, ...change }, CATEGORIES);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors)).toEqual([field]);
  });

  it.each([null, undefined, 'text', 4, []])('refuses %j without crashing', (data) => {
    expect(parseProductInput(data, CATEGORIES).ok).toBe(false);
  });
});

describe('slugify', () => {
  it.each([
    [text('Rouge à lèvres n° 5'), 'rouge-a-levres-n-5'],
    [text('Cœur éclat'), 'coeur-eclat'],
    [text('', 'أحمر شفاه', 'Lipstick'), 'lipstick'],
    [text('', 'أحمر شفاه'), 'item'],
    [text('--'), 'item'],
  ])('turns %j into %j', (name, slug) => {
    expect(slugify(name, 'item')).toBe(slug);
  });
});

describe('hero shades', () => {
  it.each(HERO_SHADES.map(({ name, hex }) => [name.en, hex]))('%s carries white text', (_name, hex) => {
    expect(contrastWithWhite(hex)).toBeGreaterThanOrEqual(4.5);
  });
});
