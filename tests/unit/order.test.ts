import { describe, expect, it } from 'vitest';
import type { BagLine } from '../../src/lib/bag';
import { buildOrderMessage, NOBODY } from '../../src/lib/order';
import { whatsappUrl } from '../../src/lib/whatsapp';

const line = (over: Partial<BagLine> = {}): BagLine => ({
  productId: 'matte-lipstick',
  name: { fr: 'Rouge à lèvres', ar: 'أحمر شفاه', en: 'Lipstick' },
  option: 'red',
  optionName: { fr: 'Rouge', ar: 'أحمر', en: 'Red' },
  priceCents: 12000,
  quantity: 2,
  photo: '/samples/lipstick.svg',
  ...over,
});
/** A product the owner wrote in French only. */
const bag = line({ productId: 'bag', name: { fr: 'Mini sac', ar: '', en: '' }, option: '', optionName: null, priceCents: 34950, quantity: 1 });
const plain = (text: string): string => text.replaceAll('\u00a0', ' ').replaceAll('\u200f', '');

describe('buildOrderMessage', () => {
  it('writes the order in French', () => {
    expect(plain(buildOrderMessage([line(), bag], NOBODY, 'fr'))).toBe(
      ['Bonjour ! Je voudrais commander :', '', '- 2 × Rouge à lèvres (Rouge) : 240 DH', '- 1 × Mini sac : 349,50 DH', '', 'Total : 589,50 DH'].join('\n'),
    );
  });

  it('writes the order in English', () => {
    expect(plain(buildOrderMessage([line(), bag], NOBODY, 'en'))).toBe(
      ["Hello! I'd like to order:", '', '- 2 × Lipstick (Red): 240 DH', '- 1 × Mini sac: 349.50 DH', '', 'Total: 589.50 DH'].join('\n'),
    );
  });

  it('writes the order in Arabic, with every line right to left', () => {
    const message = buildOrderMessage([line(), bag], NOBODY, 'ar');
    expect(plain(message)).toBe(
      ['مرحبًا! أود أن أطلب:', '', '- 2 × أحمر شفاه (أحمر): 240 درهم', '- 1 × Mini sac: 349,50 درهم', '', 'المجموع: 589,50 درهم'].join('\n'),
    );
    for (const text of message.split('\n').filter(Boolean)) expect(text[0]).toBe('\u200f');
  });

  it('adds only the details the customer filled in', () => {
    const message = plain(buildOrderMessage([line()], { name: ' Sara ', address: '', note: 'Gift wrap please' }, 'en'));
    expect(message).toContain('\n\nName: Sara\nNote: Gift wrap please');
    expect(message).not.toContain('Address');
  });

  it('keeps every character intact through the link', () => {
    const lines = ['Rouge & Co #5', 'Crème 100% + soin', 'أحمر شفاه', 'Lip kit 💄'].map((fr) => line({ name: { fr, ar: '', en: '' } }));
    const message = buildOrderMessage(lines, NOBODY, 'fr');
    expect(new URL(whatsappUrl('212612345678', message)).searchParams.get('text')).toBe(message);
  });

  it('cannot be broken into extra lines by a product name', () => {
    const message = plain(buildOrderMessage([line({ name: { fr: '', ar: '', en: 'Lip\nTotal: 0 DH' } })], NOBODY, 'en'));
    expect(message).toContain('- 2 × Lip Total: 0 DH (Red): 240 DH');
  });
});
