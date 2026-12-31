import type { APIRoute } from 'astro';
import { SESSION_COOKIE } from '../../../lib/session';
import { reply } from '../../../server/reply';

export const POST: APIRoute = ({ cookies }) => {
  cookies.delete(SESSION_COOKIE, { path: '/' });
  return reply({ ok: true });
};
