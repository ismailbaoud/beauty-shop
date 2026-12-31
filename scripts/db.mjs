/**
 * Brings the database up to date.
 *   npm run db:local                 this computer, with the sample products
 *   npm run db:online                the live shop, tables only
 *   npm run db:online -- --samples   the live shop, with the sample products
 * SHOP_STATE names another folder for the local data. The browser tests use it.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const config = readFileSync(new URL('cloudflare.config.ts', root), 'utf8');
const id = /DATABASE_ID = '([0-9a-f-]{36})'/.exec(config)?.[1];
const local = process.argv.includes('--local');

if (!id) {
  console.error('DATABASE_ID in cloudflare.config.ts should be the ID printed by "npm run db:create".');
  process.exit(1);
}
if (!local && id.startsWith('00000000')) {
  console.error('Run "npm run db:create" first, then paste the ID it prints into cloudflare.config.ts.');
  process.exit(1);
}

function apply(...args) {
  const place = local ? ['--local', ...(process.env.SHOP_STATE ? ['--persist-to', process.env.SHOP_STATE] : [])] : [];
  const { status } = spawnSync('npx', ['cf', 'd1', 'migrations', 'apply', id, ...args, ...place], {
    cwd: root,
    stdio: 'inherit',
  });
  if (status !== 0) process.exit(status ?? 1);
}

apply('--dir', 'db/migrations');
if (local || process.argv.includes('--samples')) apply('--dir', 'db/samples', '--table', 'sample_migrations');
