import { messages } from '../i18n';
import { bagTotal, type BagLine } from './bag';
import { direction, pick, type Lang } from './lang';
import { formatMoney } from './money';

export type Customer = { name: string; address: string; note: string };

export const NOBODY: Customer = { name: '', address: '', note: '' };

/** Invisible. Keeps an Arabic line right to left when it starts with a Latin product name. */
const RIGHT_TO_LEFT = '\u200f';

const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim();

export function buildOrderMessage(lines: readonly BagLine[], customer: Customer, lang: Lang): string {
  const t = messages[lang];
  const products = lines.map(({ name, optionName, priceCents, quantity }) => {
    const option = optionName ? ` (${oneLine(pick(optionName, lang))})` : '';
    return `- ${quantity} × ${t.pair(oneLine(pick(name, lang)) + option, formatMoney(priceCents * quantity, lang))}`;
  });
  const details = (['name', 'address', 'note'] as const)
    .map((field) => [t[field], oneLine(customer[field])] as const)
    .filter(([, value]) => value)
    .map(([label, value]) => t.pair(label, value));

  const message = [
    t.orderGreeting,
    '',
    ...products,
    '',
    t.pair(t.total, formatMoney(bagTotal(lines), lang)),
    ...(details.length > 0 ? ['', ...details] : []),
  ];
  const start = direction(lang) === 'rtl' ? RIGHT_TO_LEFT : '';
  return message.map((line) => line && start + line).join('\n');
}
