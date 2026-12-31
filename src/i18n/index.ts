import type { Lang } from '../lib/lang';
import { ar } from './ar';
import { en } from './en';
import { fr, type Messages } from './fr';

/** Every word customers read. Change a sentence in fr.ts, ar.ts or en.ts. */
export const messages: Record<Lang, Messages> = { fr, ar, en };
