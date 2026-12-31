import { LANGS, type Text } from './lang';
import type { PublicProduct } from './product';

export type BagLine = {
  productId: string;
  name: Text;
  /** The id of the chosen shade, or an empty string when the product has none. */
  option: string;
  optionName: Text | null;
  priceCents: number;
  quantity: number;
  photo: string;
};

/** Something that changed in the shop since a product went into the bag. */
export type Change = { kind: 'gone' | 'soldOut' | 'price'; line: BagLine };

export const MAX_QUANTITY = 20;

const isSame = (line: BagLine, productId: string, option: string): boolean =>
  line.productId === productId && line.option === option;

export function addLine(lines: readonly BagLine[], added: BagLine): BagLine[] {
  const existing = lines.find((line) => isSame(line, added.productId, added.option));
  if (!existing) return [...lines, { ...added, quantity: Math.min(added.quantity, MAX_QUANTITY) }];
  return setQuantity(lines, added.productId, added.option, existing.quantity + added.quantity);
}

export function setQuantity(
  lines: readonly BagLine[],
  productId: string,
  option: string,
  quantity: number,
): BagLine[] {
  if (quantity < 1) return lines.filter((line) => !isSame(line, productId, option));
  return lines.map((line) =>
    isSame(line, productId, option) ? { ...line, quantity: Math.min(quantity, MAX_QUANTITY) } : line,
  );
}

export const bagTotal = (lines: readonly BagLine[]): number =>
  lines.reduce((total, line) => total + line.priceCents * line.quantity, 0);

export const bagCount = (lines: readonly BagLine[]): number =>
  lines.reduce((count, line) => count + line.quantity, 0);

const isText = (value: unknown): value is Text =>
  typeof value === 'object' && value !== null && LANGS.every((lang) => typeof (value as Text)[lang] === 'string');

function isBagLine(value: unknown): value is BagLine {
  if (typeof value !== 'object' || value === null) return false;
  const line = value as Record<string, unknown>;
  const isCount = (n: unknown, max: number): boolean => Number.isInteger(n) && Number(n) >= 1 && Number(n) <= max;
  return (
    ['productId', 'option', 'photo'].every((key) => typeof line[key] === 'string') &&
    isText(line.name) &&
    (line.optionName === null || isText(line.optionName)) &&
    isCount(line.quantity, MAX_QUANTITY) &&
    isCount(line.priceCents, Number.MAX_SAFE_INTEGER)
  );
}

/** Reads the bag kept in the browser. Anything unreadable is left out. */
export function readSavedBag(text: string | null): BagLine[] {
  if (!text) return [];
  try {
    const saved: unknown = JSON.parse(text);
    return Array.isArray(saved) ? saved.filter(isBagLine) : [];
  } catch {
    return [];
  }
}

/** Brings a bag up to date with the shop, and says what changed. */
export function reconcile(
  lines: readonly BagLine[],
  fresh: readonly PublicProduct[],
): { lines: BagLine[]; changes: Change[] } {
  const kept: BagLine[] = [];
  const changes: Change[] = [];

  for (const line of lines) {
    const product = fresh.find(({ id }) => id === line.productId);
    const option = product?.options.find(({ id }) => id === line.option);
    const hasOption = option !== undefined || (line.option === '' && product?.options.length === 0);

    if (!product || (!product.soldOut && !hasOption)) {
      changes.push({ kind: 'gone', line });
    } else if (product.soldOut) {
      changes.push({ kind: 'soldOut', line });
    } else {
      const { name, priceCents, photos } = product;
      const updated = { ...line, name, optionName: option?.name ?? null, priceCents, photo: photos[0] ?? '' };
      if (priceCents !== line.priceCents) changes.push({ kind: 'price', line: updated });
      kept.push(updated);
    }
  }
  return { lines: kept, changes };
}
