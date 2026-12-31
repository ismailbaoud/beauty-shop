import type { Lang } from './lang';

const LOCALES: Record<Lang, string> = { fr: 'fr-FR', ar: 'ar-MA', en: 'en-GB' };
const DIRHAM: Record<Lang, string> = { fr: 'DH', ar: 'درهم', en: 'DH' };

export const MAX_PRICE_CENTS = 10_000_000;

/** "349,50 DH", "349,50 درهم" or "349.50 DH". Whole prices have no decimals. */
export function formatMoney(cents: number, lang: Lang): string {
  const digits = cents % 100 === 0 ? 0 : 2;
  const amount = (cents / 100).toLocaleString(LOCALES[lang], {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return `${amount}\u00a0${DIRHAM[lang]}`;
}

/** Arabic keyboards can type their own digits. */
export const toWesternDigits = (text: string): string =>
  text.replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660)).replaceAll('٫', ',');

/** Reads what someone types on a phone: "180", "349,50", "1 250.00", "180 DH", "١٨٠ درهم". */
export function parsePrice(text: string): number | null {
  const compact = toWesternDigits(text)
    .replace(/[\s\u00a0\u202f]/g, '')
    .replace(/(?:dhs?|mad|درهم|د\.م\.?)$/i, '');
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(compact);
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return cents > 0 && cents <= MAX_PRICE_CENTS ? cents : null;
}
