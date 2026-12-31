import type { AstroGlobal } from 'astro';
import { isLang, LANG_COOKIE, preferredLang, type Lang } from '../lib/lang';

/** The language for "not found" and error pages, which can stand in for any address. */
export function errorPageLang({ originPathname, cookies, request }: AstroGlobal): Lang {
  const inAddress = originPathname.split('/')[1];
  return isLang(inAddress)
    ? inAddress
    : preferredLang(cookies.get(LANG_COOKIE)?.value, request.headers.get('Accept-Language'));
}
