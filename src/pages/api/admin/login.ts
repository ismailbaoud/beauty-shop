import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { createSession, samePassword, SESSION_COOKIE, SESSION_SECONDS } from '../../../lib/session';
import { clearFailures, isLockedOut, recordFailure } from '../../../server/login-attempts';
import { readJson, refuse, reply } from '../../../server/reply';

export const POST: APIRoute = async ({ request, cookies, clientAddress }) => {
  const now = Math.floor(Date.now() / 1000);
  if (await isLockedOut(clientAddress, now))
    return refuse('Too many wrong passwords. Wait 15 minutes, then try again.', 429);

  const body = await readJson(request);
  const password = typeof body === 'object' && body !== null && 'password' in body ? String(body.password) : '';
  if (!(await samePassword(password, env.ADMIN_PASSWORD))) {
    await recordFailure(clientAddress, now);
    return refuse('That password is not right. Check it and try again.', 401);
  }

  await clearFailures(clientAddress);
  cookies.set(SESSION_COOKIE, await createSession(env.SESSION_SECRET, now), {
    httpOnly: true,
    maxAge: SESSION_SECONDS,
    path: '/',
    sameSite: 'strict',
    secure: import.meta.env.PROD,
  });
  return reply({ ok: true });
};
