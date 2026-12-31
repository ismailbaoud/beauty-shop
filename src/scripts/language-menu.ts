import { LANG_COOKIE } from '../lib/lang';
import { findAll } from './dom';

for (const link of findAll<HTMLAnchorElement>('.languages a')) {
  link.addEventListener('click', () => {
    document.cookie = `${LANG_COOKIE}=${link.lang}; path=/; max-age=31536000; samesite=lax`;
    // Keeps the category that was picked after the page loaded.
    link.search = location.search;
  });
}
