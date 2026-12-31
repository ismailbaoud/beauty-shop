import { env } from 'cloudflare:workers';
import { connectionOf } from '../lib/connection';

const MAX_ATTEMPTS = 5;
const LOCK_SECONDS = 15 * 60;

/**
 * Counts a try and says whether it may go ahead. Call it before checking the password: counting
 * and deciding are one step in the database, so tries sent at the same moment cannot slip past.
 */
export async function startAttempt(address: string, now: number): Promise<boolean> {
  const [, counted] = await env.DB.batch([
    env.DB.prepare('DELETE FROM login_attempts WHERE window_start <= ?').bind(now - LOCK_SECONDS),
    env.DB.prepare(
      `INSERT INTO login_attempts (ip, count, window_start) VALUES (?, 1, ?)
       ON CONFLICT (ip) DO UPDATE SET count = count + 1 WHERE count < ? RETURNING count`,
    ).bind(connectionOf(address), now, MAX_ATTEMPTS),
  ]);
  return counted!.results.length > 0;
}

export async function clearAttempts(address: string): Promise<void> {
  await env.DB.prepare('DELETE FROM login_attempts WHERE ip = ?').bind(connectionOf(address)).run();
}
