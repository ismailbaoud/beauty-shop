import type { APIRoute } from 'astro';
import { pick } from '../../../lib/lang';
import { parseSettings } from '../../../lib/settings';
import { refreshPages } from '../../../server/page-cache';
import { getUsedCategories } from '../../../server/products';
import { readJson, reply } from '../../../server/reply';
import { getSettings, saveSettings } from '../../../server/settings';

export const GET: APIRoute = async () => reply(await getSettings());

export const PUT: APIRoute = async ({ request, cache }) => {
  const parsed = parseSettings(await readJson(request));
  if (!parsed.ok) return reply({ errors: parsed.errors }, 422);

  const [before, used] = await Promise.all([getSettings(), getUsedCategories()]);
  const missing = used.find((id) => !parsed.value.categories.some((category) => category.id === id));
  if (missing) {
    const category = before.categories.find(({ id }) => id === missing);
    const name = category ? pick(category.name, 'en') : missing;
    return reply({ errors: { categories: `"${name}" still has products. Move or delete them first.` } }, 422);
  }

  await saveSettings(parsed.value);
  await refreshPages(cache);
  return reply(parsed.value);
};
