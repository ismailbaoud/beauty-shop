import { describe, expect, it } from 'vitest';
import { messages } from '../../src/i18n';
import { LANGS, parseText, pick, preferredLang } from '../../src/lib/lang';

describe('preferredLang', () => {
  it.each([
    ['ar', 'fr-FR,fr;q=0.9', 'ar'],
    [undefined, 'ar-MA,ar;q=0.9,fr;q=0.8', 'ar'],
    [undefined, 'en-US,en;q=0.9', 'en'],
    [undefined, 'es-ES,en;q=0.5,ar;q=0.7', 'ar'],
    [undefined, 'es-ES,fr;q=0', 'fr'],
    [undefined, 'de', 'fr'],
    ['xx', null, 'fr'],
    [undefined, ';;q=,,', 'fr'],
  ])('chosen %j with browser %j gives %s', (chosen, header, lang) => {
    expect(preferredLang(chosen, header)).toBe(lang);
  });
});

describe('texts', () => {
  it('falls back to another language instead of a blank', () => {
    expect(pick({ fr: 'Sac', ar: 'حقيبة', en: '' }, 'ar')).toBe('حقيبة');
    expect(pick({ fr: 'Sac', ar: '', en: 'Bag' }, 'ar')).toBe('Sac');
    expect(pick({ fr: '', ar: '', en: 'Bag' }, 'fr')).toBe('Bag');
    expect(pick({ fr: '', ar: '', en: '' }, 'fr')).toBe('');
  });

  it('reads what the admin page sends', () => {
    expect(parseText({ fr: ' Sac ' }, 5)).toEqual({ fr: 'Sac', ar: '', en: '' });
    expect(parseText({ fr: 'Un grand sac' }, 5)).toBeNull();
    expect(parseText({ fr: 3 }, 5)).toBeNull();
    expect(parseText('Sac', 5)).toBeNull();
    expect(parseText(null, 5)).toBeNull();
  });
});

describe('translations', () => {
  const flat = (value: unknown): string[] =>
    typeof value === 'function' ? [String(value('x', 'y', 3))] : Array.isArray(value) ? value.flatMap(flat) : [String(value)];

  it.each(LANGS)('%s has every sentence', (lang) => {
    for (const [key, value] of Object.entries(messages[lang]))
      for (const text of flat(value)) expect(text.trim(), key).not.toBe('');
  });

  it('writes Arabic sentences in Arabic letters', () => {
    for (const [key, value] of Object.entries(messages.ar))
      if (key !== 'pair' && key !== 'inShade') expect(flat(value).join(' '), key).toMatch(/[\u0600-\u06ff]/);
  });

  it('counts the way each language does', () => {
    expect([0, 1, 2].map(messages.fr.items)).toEqual(['0 article', '1 article', '2 articles']);
    expect([1, 2].map(messages.en.items)).toEqual(['1 item', '2 items']);
    expect([1, 2, 3, 11, 100].map(messages.ar.items)).toEqual(['منتج واحد', 'منتجان', '3 منتجات', '11 منتجًا', '100 منتج']);
  });
});
