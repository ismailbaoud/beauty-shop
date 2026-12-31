import type { APIRoute } from 'astro';
import { LANG_COOKIE, preferredLang } from '../lib/lang';

/** Sends people who open the shop's plain address to their language. */
export const GET: APIRoute = ({ cookies, request, url, redirect }) => {
  const lang = preferredLang(cookies.get(LANG_COOKIE)?.value, request.headers.get('Accept-Language'));
  return redirect(`/${lang}${url.search}`, 302);
};
