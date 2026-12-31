export const LANGS = ['fr', 'ar', 'en'] as const;
export type Lang = (typeof LANGS)[number];

/** Something the owner writes: one text per language, empty where there is no translation. */
export type Text = Record<Lang, string>;

export const DEFAULT_LANG: Lang = 'fr';
export const LANG_NAMES: Text = { fr: 'Français', ar: 'العربية', en: 'English' };
export const LANG_COOKIE = 'lang';
export const EMPTY_TEXT: Text = { fr: '', ar: '', en: '' };

export const isLang = (value: unknown): value is Lang => LANGS.some((lang) => lang === value);
export const direction = (lang: Lang): 'rtl' | 'ltr' => (lang === 'ar' ? 'rtl' : 'ltr');

/** The text in this language, or in another one when it is not translated. */
export const pick = (text: Text, lang: Lang): string => text[lang] || LANGS.map((other) => text[other]).find(Boolean) || '';

/** The language for someone who opens the shop without choosing one. */
export function preferredLang(chosen: string | undefined, acceptLanguage: string | null): Lang {
  if (isLang(chosen)) return chosen;
  const wanted = (acceptLanguage ?? '')
    .split(',')
    .map((part) => {
      const [tag = '', ...rest] = part.trim().toLowerCase().split(';');
      const quality = rest.map((p) => p.trim()).find((p) => p.startsWith('q='));
      return { lang: tag.split('-')[0], quality: quality ? Number(quality.slice(2)) || 0 : 1 };
    })
    .filter(({ quality }) => quality > 0)
    .sort((a, b) => b.quality - a.quality)
    .map(({ lang }) => lang);
  return wanted.find(isLang) ?? DEFAULT_LANG;
}

/** Reads a text sent by the admin page. Null when it is not one, or too long in any language. */
export function parseText(value: unknown, maxLength: number): Text | null {
  if (typeof value !== 'object' || value === null) return null;
  const text = { ...EMPTY_TEXT };
  for (const lang of LANGS) {
    const part = (value as Record<string, unknown>)[lang];
    if (part !== undefined && typeof part !== 'string') return null;
    text[lang] = (part ?? '').trim();
    if (text[lang].length > maxLength) return null;
  }
  return text;
}

export const isEmpty = (text: Text): boolean => LANGS.every((lang) => !text[lang]);
