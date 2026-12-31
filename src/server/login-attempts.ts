import { env } from 'cloudflare:workers';

const MAX_FAILURES = 5;
const LOCK_SECONDS = 15 * 60;

export async function isLockedOut(ip: string, now: number): Promise<boolean> {
  const row = await env.DB.prepare('SELECT count FROM login_attempts WHERE ip = ? AND window_start > ?')
    .bind(ip, now - LOCK_SECONDS)
    .first<{ count: number }>();
  return (row?.count ?? 0) >= MAX_FAILURES;
}

export async function recordFailure(ip: string, now: number): Promise<void> {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM login_attempts WHERE window_start <= ?').bind(now - LOCK_SECONDS),
    env.DB.prepare(
      'INSERT INTO login_attempts (ip, count, window_start) VALUES (?, 1, ?) ON CONFLICT (ip) DO UPDATE SET count = count + 1',
    ).bind(ip, now),
  ]);
}

export async function clearFailures(ip: string): Promise<void> {
  await env.DB.prepare('DELETE FROM login_attempts WHERE ip = ?').bind(ip).run();
}
