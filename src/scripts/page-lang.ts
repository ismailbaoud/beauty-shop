import { messages } from '../i18n';
import { DEFAULT_LANG, isLang } from '../lib/lang';

const inPage = document.documentElement.lang;

export const lang = isLang(inPage) ? inPage : DEFAULT_LANG;
export const t = messages[lang];
