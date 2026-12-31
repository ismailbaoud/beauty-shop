import type { FullConfig } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { STARTING_SETTINGS } from '../../src/config/shop';

export const TEST_SETTINGS = { ...STARTING_SETTINGS, whatsappNumber: '212612345678' };

/** Gives the test shop a WhatsApp number. It has its own data, apart from the products you try out. */
export default async function prepare({ projects }: FullConfig): Promise<void> {
  const baseURL = projects[0]!.use.baseURL!;
  const headers = { Origin: baseURL, 'Content-Type': 'application/json' };
  const password = parseEnv(readFileSync('.dev.vars', 'utf8')).ADMIN_PASSWORD;
  const login = await fetch(`${baseURL}/api/admin/login`, { method: 'POST', headers, body: JSON.stringify({ password }) });
  const cookie = login.headers.get('set-cookie')?.split(';')[0] ?? '';
  const saved = await fetch(`${baseURL}/api/admin/settings`, {
    method: 'PUT',
    headers: { ...headers, Cookie: cookie },
    body: JSON.stringify(TEST_SETTINGS),
  });
  if (!saved.ok) throw new Error(`The test shop did not take its settings: ${saved.status}`);
}
