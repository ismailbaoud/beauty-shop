import { toWesternDigits } from './money';

const MOROCCO = '212';

/**
 * Reads a phone number as people write it, and returns it the way WhatsApp links need it:
 * country code first, digits only. "06 12 34 56 78" becomes "212612345678".
 */
export function parseWhatsappNumber(text: string): string | null {
  const typed = toWesternDigits(text).replace(/[\s\u00a0\u202f\u200e\u200f().-]/g, '');
  if (!/^\+?\d+$/.test(typed)) return null;

  let digits = typed.replace(/^\+|^00/, '');
  const isInternational = digits !== typed;
  if (!isInternational && /^0?[5-7]\d{8}$/.test(digits)) digits = MOROCCO + digits.replace(/^0/, '');
  if (digits.startsWith(MOROCCO)) {
    digits = digits.replace(/^2120/, MOROCCO);
    return /^212[5-7]\d{8}$/.test(digits) ? digits : null;
  }
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

export const whatsappUrl = (number: string, message = ''): string =>
  `https://wa.me/${number}${message && `?text=${encodeURIComponent(message)}`}`;
