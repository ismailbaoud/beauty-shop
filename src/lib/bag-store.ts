import { atom } from 'nanostores';
import { readSavedBag, reconcile, type BagLine, type Change } from './bag';
import type { PublicProduct } from './product';

const KEY = 'bag';

/** Storage can be switched off (private browsing). The bag then lasts for one page. */
function load(): BagLine[] {
  try {
    return readSavedBag(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

export const bag = atom<BagLine[]>(load());

bag.listen((lines) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // Nothing to do: the bag still works until the page closes.
  }
});

// Another tab changed the bag, or the browser brought back an old copy of this page.
addEventListener('storage', (event) => {
  if (event.key === KEY) bag.set(load());
});
addEventListener('pageshow', (event) => {
  if (event.persisted) bag.set(load());
});

/** Checks prices and stock with the shop. Returns what changed. */
export async function refreshBag(): Promise<Change[]> {
  const ids = [...new Set(bag.get().map(({ productId }) => productId))];
  if (ids.length === 0) return [];
  const response = await fetch(`/api/products?ids=${ids.map(encodeURIComponent).join(',')}`);
  if (!response.ok) throw new Error(`Bag check failed with status ${response.status}`);
  const fresh = (await response.json()) as PublicProduct[];
  // Lines added while we waited were not asked about, so they stay as they are.
  const asked = bag.get().filter(({ productId }) => ids.includes(productId));
  const { lines, changes } = reconcile(asked, fresh);
  bag.set([...lines, ...bag.get().filter(({ productId }) => !ids.includes(productId))]);
  return changes;
}
