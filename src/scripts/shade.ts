import { find, findAll } from './dom';

const root = document.documentElement;
const smear = find<SVGElement>('[data-smear]');
const under = find<SVGElement>('[data-smear-under]');
const nameLabel = find('[data-shade-name]');
const inputs = findAll<HTMLInputElement>('[data-shades] input');

const currentShade = (): string => getComputedStyle(root).getPropertyValue('--shade').trim();
let shade = currentShade();

function select(input: HTMLInputElement): void {
  if (nameLabel) nameLabel.textContent = input.dataset.name ?? '';
  // The old colour stays underneath while the new one is painted over it.
  if (under) under.style.stroke = shade;
  shade = input.value;
  root.style.setProperty('--shade', shade);
  if (smear) {
    smear.classList.remove('is-repainting');
    void smear.getBoundingClientRect(); // Restarts the animation.
    smear.classList.add('is-repainting');
  }
  try {
    localStorage.setItem('shade', shade);
  } catch {
    // The shade lasts for this page only.
  }
}

for (const input of inputs) {
  const isSaved = input.value.toLowerCase() === root.style.getPropertyValue('--shade').trim().toLowerCase();
  if (isSaved) {
    input.checked = true;
    if (nameLabel) nameLabel.textContent = input.dataset.name ?? '';
    shade = input.value;
  }
  input.addEventListener('change', () => select(input));
}
