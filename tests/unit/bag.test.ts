import { describe, expect, it } from 'vitest';
import { addLine, bagCount, bagTotal, readSavedBag, reconcile, setQuantity, type BagLine } from '../../src/lib/bag';
import type { PublicProduct } from '../../src/lib/product';

const text = (en: string) => ({ fr: '', ar: '', en });
const red = { id: 'red', name: text('Red'), hex: '#C4123F' };

const line = (over: Partial<BagLine> = {}): BagLine => ({
  productId: 'lip',
  name: text('Lipstick'),
  option: 'red',
  optionName: text('Red'),
  priceCents: 1800,
  quantity: 1,
  photo: '/samples/lipstick.svg',
  ...over,
});
const product = (over: Partial<PublicProduct> = {}): PublicProduct => ({
  id: 'lip',
  name: text('Lipstick'),
  description: text(''),
  category: 'makeup',
  priceCents: 1800,
  shade: '#C4123F',
  options: [red],
  photos: ['/samples/lipstick.svg'],
  soldOut: false,
  ...over,
});

describe('bag', () => {
  it('merges the same product and option, keeps other options apart', () => {
    const lines = addLine(addLine(addLine([], line()), line({ quantity: 2 })), line({ option: 'nude' }));
    expect(lines.map((l) => [l.option, l.quantity])).toEqual([['red', 3], ['nude', 1]]);
    expect(bagCount(lines)).toBe(4);
    expect(bagTotal(lines)).toBe(7200);
  });

  it('stops at 20 of one thing', () => {
    expect(addLine([line({ quantity: 19 })], line({ quantity: 5 }))[0]?.quantity).toBe(20);
    expect(setQuantity([line()], 'lip', 'red', 99)[0]?.quantity).toBe(20);
  });

  it('removes a line at zero', () => {
    expect(setQuantity([line()], 'lip', 'red', 0)).toEqual([]);
  });
});

describe('readSavedBag', () => {
  it.each([null, '', '{junk', '{}', '42', '[null, 3, {"productId": 1}]'])('gives an empty bag for %j', (text) => {
    expect(readSavedBag(text)).toEqual([]);
  });

  it('keeps good lines and drops broken ones', () => {
    const saved = JSON.stringify([line(), { ...line(), quantity: -4 }, { ...line(), priceCents: 'x' }, { ...line(), name: 'Lipstick' }]);
    expect(readSavedBag(saved)).toEqual([line()]);
  });
});

describe('reconcile', () => {
  it('says nothing when nothing changed', () => {
    expect(reconcile([line()], [product()])).toEqual({ lines: [line()], changes: [] });
  });

  it('takes the new price and tells the customer', () => {
    const { lines, changes } = reconcile([line()], [product({ priceCents: 2000 })]);
    expect(lines[0]?.priceCents).toBe(2000);
    expect(changes).toEqual([{ kind: 'price', line: line({ priceCents: 2000 }) }]);
  });

  it('takes new names, so a bag filled before a translation still reads well', () => {
    const name = { fr: 'Rouge à lèvres', ar: 'أحمر شفاه', en: 'Lipstick' };
    const renamed = { ...red, name: { fr: 'Rouge', ar: 'أحمر', en: 'Red' } };
    const { lines, changes } = reconcile([line()], [product({ name, options: [renamed] })]);
    expect(lines).toEqual([line({ name, optionName: renamed.name })]);
    expect(changes).toEqual([]);
  });

  it('drops what can no longer be ordered and says why', () => {
    const gone = line({ productId: 'gone' });
    const soldOut = line();
    const otherShade = line({ productId: 'two', option: 'peach' });
    const needsShade = line({ productId: 'two', option: '', optionName: null });
    const fresh = [product({ soldOut: true }), product({ id: 'two' })];
    expect(reconcile([gone, soldOut, otherShade, needsShade], fresh)).toEqual({
      lines: [],
      changes: [
        { kind: 'gone', line: gone },
        { kind: 'soldOut', line: soldOut },
        { kind: 'gone', line: otherShade },
        { kind: 'gone', line: needsShade },
      ],
    });
  });
});
