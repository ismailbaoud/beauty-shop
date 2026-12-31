import { bagCount, bagTotal } from '../lib/bag';
import { bag } from '../lib/bag-store';
import { formatMoney } from '../lib/money';
import { find, findAll, makeDismissable } from './dom';
import { lang, t } from './page-lang';

const dialog = find<HTMLDialogElement>('#bag');
const counter = find('[data-bag-count]');
const bar = find<HTMLButtonElement>('[data-bag-bar]');
const summary = find('[data-bag-summary]');
let shownCount = bagCount(bag.get());

bag.subscribe((lines) => {
  const count = bagCount(lines);
  document.documentElement.toggleAttribute('data-has-bag', count > 0);
  if (bar) bar.inert = count === 0;
  if (summary && count > 0)
    summary.textContent = `${t.items(count)} · ${formatMoney(bagTotal(lines), lang)}`;
  if (counter) {
    counter.hidden = count === 0;
    counter.textContent = String(count);
    if (count > shownCount) {
      counter.classList.remove('is-bumped');
      void counter.offsetWidth; // Restarts the animation.
      counter.classList.add('is-bumped');
    }
  }
  shownCount = count;
});

/** The bag's contents load on first use, so browsing stays light. */
let mounted: Promise<void> | undefined;
const mountBag = (): Promise<void> =>
  (mounted ??= import('../components/bag/mount')
    .then(({ mount }) => mount(find('[data-bag-root]')!, dialog!))
    .catch((error: unknown) => {
      console.error(error);
      mounted = undefined;
      const title = find('.panel__loading', dialog!);
      if (title) title.textContent = t.bagFailed;
    }));

if (dialog) {
  makeDismissable(dialog);
  for (const button of findAll('[data-open-bag]')) {
    button.addEventListener('pointerenter', () => void mountBag(), { once: true });
    button.addEventListener('click', () => {
      void mountBag();
      dialog.showModal();
      dialog.dispatchEvent(new Event('bag-open'));
    });
  }
}
