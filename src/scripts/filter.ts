import { announce, find, findAll, prefersStill } from './dom';
import { t } from './page-lang';

const cards = findAll('[data-grid] [data-card]');
const chips = findAll<HTMLAnchorElement>('.chip[data-category]');
const title = find('[data-products-title]');
const empty = find('[data-empty]');
const section = find('#products');

function show(category: string): void {
  let count = 0;
  for (const card of cards) {
    card.hidden = category !== '' && card.dataset.category !== category;
    if (!card.hidden) count += 1;
  }
  let label = t.allProducts;
  for (const chip of chips) {
    const isActive = chip.dataset.category === category;
    if (isActive) chip.setAttribute('aria-current', 'true');
    else chip.removeAttribute('aria-current');
    if (isActive && category) label = chip.textContent?.trim() ?? label;
  }
  if (title) title.textContent = label;
  if (empty) empty.hidden = count > 0;
  announce(t.pair(label, t.products(count)));
}

/** Cards glide to their new places where the browser can do it. */
function showSmoothly(category: string): void {
  if (!document.startViewTransition || prefersStill() || cards.length > 60) return show(category);
  cards.forEach((card, i) => (card.style.viewTransitionName = `card-${i}`));
  document.documentElement.classList.add('is-filtering');
  document
    .startViewTransition(() => show(category))
    .finished.finally(() => {
      cards.forEach((card) => (card.style.viewTransitionName = ''));
      document.documentElement.classList.remove('is-filtering');
    });
}

const categoryInUrl = (): string => new URLSearchParams(location.search).get('category') ?? '';

for (const chip of chips) {
  chip.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const category = chip.dataset.category ?? '';
    if (category !== categoryInUrl()) history.pushState(null, '', location.pathname + (category ? `?category=${category}` : ''));
    showSmoothly(category);
    chip.scrollIntoView({ block: 'nearest', inline: 'center', behavior: prefersStill() ? 'auto' : 'smooth' });
    section?.scrollIntoView({ block: 'start', behavior: prefersStill() ? 'auto' : 'smooth' });
  });
}
addEventListener('popstate', () => show(categoryInUrl()));
