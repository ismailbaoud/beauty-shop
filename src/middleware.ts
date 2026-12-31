import { env } from 'cloudflare:workers';
import { defineMiddleware } from 'astro:middleware';
import { isValidSession, SESSION_COOKIE } from './lib/session';
import { refuse } from './server/reply';

const HEADERS = {
  'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Content-Type-Options': 'nosniff',
};

const LOGIN_ROUTES = ['/admin/login', '/api/admin/login'];

export const onRequest = defineMiddleware(async (context, next) => {
  // The route Astro matched, not the address as typed: "/api/%61dmin" must not slip through.
  const route = context.routePattern.replace(/\/+$/, '');
  const isAdminApi = route.startsWith('/api/admin/');
  const isAdmin = isAdminApi || route === '/admin' || route.startsWith('/admin/');

  if (isAdminApi && context.request.method !== 'GET' && context.request.headers.get('Origin') !== context.url.origin)
    return refuse('This request came from another website.', 403);

  if (isAdmin && !LOGIN_ROUTES.includes(route)) {
    const token = context.cookies.get(SESSION_COOKIE)?.value;
    const signedIn = await isValidSession(token, env.SESSION_SECRET, Math.floor(Date.now() / 1000));
    if (!signedIn) return isAdminApi ? refuse('Sign in again to continue.', 401) : context.redirect('/admin/login');
  }

  const response = await next();
  for (const [name, value] of Object.entries(HEADERS)) response.headers.set(name, value);
  if (isAdmin) {
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Robots-Tag', 'noindex');
  }
  return response;
});
