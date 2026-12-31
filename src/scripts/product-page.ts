import { MAX_QUANTITY } from '../lib/bag';
import { addToBag, productById } from './add-to-bag';
import { find, findAll } from './dom';
import { t } from './page-lang';

const form = find<HTMLFormElement>('[data-product-form]');
const gallery = find('[data-gallery]');
const track = gallery && find('.gallery__track', gallery);

if (form) {
  const product = productById(form.dataset.id);
  const output = find<HTMLOutputElement>('[data-quantity]', form);
  const addButton = find<HTMLButtonElement>('.buy__add', form);
  let quantity = 1;
  let resetLabel: ReturnType<typeof setTimeout>;

  for (const button of findAll<HTMLButtonElement>('[data-step]', form)) {
    button.addEventListener('click', () => {
      quantity = Math.min(Math.max(quantity + Number(button.dataset.step), 1), MAX_QUANTITY);
      if (output) output.textContent = String(quantity);
    });
  }

  form.addEventListener('change', (event) => {
    const hex = (event.target as HTMLElement).dataset.hex;
    if (hex) gallery?.style.setProperty('--swatch', hex);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!product || !addButton) return;
    const photo = findAll<HTMLImageElement>('img', gallery ?? document)[currentPhoto()] ?? null;
    const chosen = new FormData(form).get('option');
    addToBag(product, product.options.find(({ id }) => id === chosen), quantity, photo);
    addButton.textContent = t.added;
    clearTimeout(resetLabel);
    resetLabel = setTimeout(() => (addButton.textContent = t.addToBag), 1600);
  });
}

function currentPhoto(): number {
  return track ? Math.round(Math.abs(track.scrollLeft) / Math.max(track.clientWidth, 1)) : 0;
}

if (track && gallery) {
  const dots = findAll('.gallery__dots i', gallery);
  const mark = (): void => dots.forEach((dot, i) => dot.classList.toggle('is-current', i === currentPhoto()));
  track.addEventListener('scroll', mark, { passive: true });
  mark();
}
