import { addLine } from '../lib/bag';
import { bag } from '../lib/bag-store';
import { pick } from '../lib/lang';
import type { ProductOption } from '../lib/product';
import { announce, find, findAll, makeDismissable } from './dom';
import { flyToBag } from './fly';
import { pageData, type Buyable } from './page-data';
import { lang, t } from './page-lang';

export const productById = (id: string | undefined): Buyable | undefined => pageData.products.find((p) => p.id === id);

export function addToBag(
  product: Buyable,
  option: ProductOption | undefined,
  quantity: number,
  photo: HTMLImageElement | null,
): void {
  bag.set(
    addLine(bag.get(), {
      productId: product.id,
      name: product.name,
      option: option?.id ?? '',
      optionName: option?.name ?? null,
      priceCents: product.priceCents,
      quantity,
      photo: product.photos[0] ?? '',
    }),
  );
  flyToBag(photo);
  const name = pick(product.name, lang);
  announce(t.inYourBag(option ? t.inShade(name, pick(option.name, lang)) : name));
}

const chooser = find<HTMLDialogElement>('#choose');
const list = find('[data-choose-list]');
if (chooser) makeDismissable(chooser);

function showTick(button: HTMLElement): void {
  button.classList.add('is-added');
  setTimeout(() => button.classList.remove('is-added'), 1400);
}

function chooseShade(product: Buyable, choose: (option: ProductOption) => void): void {
  if (!chooser || !list) return;
  find('[data-choose-name]', chooser)!.textContent = pick(product.name, lang);
  list.replaceChildren(
    ...product.options.map((option) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'choose__option';
      button.style.setProperty('--swatch', option.hex);
      button.textContent = pick(option.name, lang);
      button.addEventListener('click', () => {
        chooser.close();
        choose(option);
      });
      item.appendChild(button);
      return item;
    }),
  );
  chooser.showModal();
}

for (const button of findAll<HTMLButtonElement>('[data-add]')) {
  button.addEventListener('click', () => {
    const product = productById(button.dataset.add);
    if (!product) return;
    const photo = find<HTMLImageElement>('img', button.closest('[data-card]')!);
    const add = (option?: ProductOption): void => {
      addToBag(product, option, 1, photo);
      showTick(button);
    };
    if (product.options.length > 1) chooseShade(product, add);
    else add(product.options[0]);
  });
}
