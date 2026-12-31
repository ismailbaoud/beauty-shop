import { createRoot } from 'react-dom/client';
import { Bag } from './Bag';

export function mount(root: HTMLElement, dialog: HTMLDialogElement): void {
  createRoot(root).render(<Bag dialog={dialog} />);
}
