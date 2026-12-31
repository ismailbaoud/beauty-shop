import { env } from 'cloudflare:workers';
import { STARTING_SETTINGS } from '../config/shop';
import type { Settings } from '../lib/settings';

export async function getSettings(): Promise<Settings> {
  const saved = await env.DB.prepare('SELECT data FROM settings WHERE id = 1').first<string>('data');
  return saved ? { ...STARTING_SETTINGS, ...(JSON.parse(saved) as Settings) } : STARTING_SETTINGS;
}

export async function saveSettings(settings: Settings): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO settings (id, data, updated_at) VALUES (1, ?, ?)
     ON CONFLICT (id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
  )
    .bind(JSON.stringify(settings), Math.floor(Date.now() / 1000))
    .run();
}
