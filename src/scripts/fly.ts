import { find, prefersStill } from './dom';

/** Sends a copy of the photo to wherever the bag is on this screen. */
export function flyToBag(photo: HTMLImageElement | null): void {
  if (!photo || prefersStill()) return;
  const bar = find('[data-bag-bar]');
  const usesBar = bar && getComputedStyle(bar).display !== 'none';
  const from = photo.getBoundingClientRect();
  const icon = find<SVGElement>('[data-fly-target] svg')?.getBoundingClientRect();
  const to = usesBar ? { x: innerWidth / 2, y: innerHeight - 40 } : icon && { x: icon.x + icon.width / 2, y: icon.y + icon.height / 2 };
  if (!to || from.width === 0) return;

  const copy = photo.cloneNode() as HTMLImageElement;
  copy.alt = '';
  copy.className = 'flying';
  Object.assign(copy.style, { left: `${from.x}px`, top: `${from.y}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.appendChild(copy);

  const x = to.x - (from.x + from.width / 2);
  const y = to.y - (from.y + from.height / 2);
  copy
    .animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: `translate(${x * 0.35}px, ${y * 0.35 - 70}px) scale(.55) rotate(-8deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${x}px, ${y}px) scale(.06) rotate(10deg)`, opacity: 0.5 },
      ],
      { duration: 620, easing: 'cubic-bezier(.45,.05,.35,1)' },
    )
    .finished.finally(() => copy.remove());
}
