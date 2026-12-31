import type { Settings } from '../lib/settings';

/**
 * What the shop starts with. The owner changes the name, WhatsApp number, tagline and
 * categories at /admin; what is saved there replaces these values.
 */
export const STARTING_SETTINGS: Settings = {
  name: 'Beauty Shop',
  tagline: {
    fr: 'Maquillage, sacs et petits plus, choisis avec amour.',
    ar: 'مكياج وحقائب ولمسات صغيرة مختارة بحب.',
    en: 'Makeup, bags and little extras, picked with love.',
  },
  whatsappNumber: '',
  categories: [
    { id: 'makeup', name: { fr: 'Maquillage', ar: 'مكياج', en: 'Makeup' } },
    { id: 'bags', name: { fr: 'Sacs', ar: 'حقائب', en: 'Bags' } },
    { id: 'gift-packs', name: { fr: 'Coffrets cadeaux', ar: 'علب هدايا', en: 'Gift packs' } },
    { id: 'accessories', name: { fr: 'Accessoires', ar: 'إكسسوارات', en: 'Accessories' } },
  ],
};

/** The shades on the first screen. Keep them dark enough for white text. */
export const HERO_SHADES = [
  { hex: '#C4123F', name: { fr: 'Rouge laqué', ar: 'أحمر لامع', en: 'Lacquer red' } },
  { hex: '#B83266', name: { fr: 'Rose sauvage', ar: 'وردي بري', en: 'Wild rose' } },
  { hex: '#A8452C', name: { fr: 'Terracotta', ar: 'تيراكوتا', en: 'Terracotta' } },
  { hex: '#8E1F4B', name: { fr: 'Fruits rouges', ar: 'توتي', en: 'Berry' } },
  { hex: '#5B1F52', name: { fr: 'Prune', ar: 'برقوقي', en: 'Plum' } },
];
