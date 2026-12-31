/** Only what is needed: Cloudflare's own `Element` type clashes with the browser's full one. */
type Searchable = Pick<ParentNode, 'querySelector' | 'querySelectorAll'>;

export const find = <T extends Element = HTMLElement>(selector: string, within: Searchable = document): T | null =>
  within.querySelector<T>(selector);

export const findAll = <T extends Element = HTMLElement>(selector: string, within: Searchable = document): T[] => [
  ...within.querySelectorAll<T>(selector),
];

export const prefersStill = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function announce(text: string): void {
  const region = find('[data-announce]');
  if (region) region.textContent = text;
}

/** Closes a dialog from its close button or a tap on the darkened page. */
export function makeDismissable(dialog: HTMLDialogElement): void {
  dialog.addEventListener('click', (event) => {
    const target = event.target as Element;
    if (target === dialog || target.closest('[data-close]')) dialog.close();
  });
}
