import { describe, expect, it } from 'vitest';
import { formatMoney, parsePrice } from '../../src/lib/money';

describe('parsePrice', () => {
  it.each([
    ['180', 18000],
    ['349.5', 34950],
    ['349,50', 34950],
    [' 1 250,00 ', 125000],
    ['180 DH', 18000],
    ['180dhs', 18000],
    ['180 MAD', 18000],
    ['180 درهم', 18000],
    ['١٨٠٫٥٠', 18050],
    ['0.29', 29],
    ['19.99', 1999],
  ])('reads %j as %i cents', (text, cents) => {
    expect(parsePrice(text)).toBe(cents);
  });

  it.each(['', 'abc', 'DH', '-3', '1.2.3', '18.505', '1,250.00', '0', '999999999', '18 €'])('refuses %j', (text) => {
    expect(parsePrice(text)).toBeNull();
  });
});

describe('formatMoney', () => {
  it.each([
    ['fr', '349,50\u00a0DH', '180\u00a0DH'],
    ['ar', '349,50\u00a0درهم', '180\u00a0درهم'],
    ['en', '349.50\u00a0DH', '180\u00a0DH'],
  ] as const)('writes dirhams in %s', (lang, broken, whole) => {
    expect(formatMoney(34950, lang)).toBe(broken);
    expect(formatMoney(18000, lang)).toBe(whole);
  });
});
