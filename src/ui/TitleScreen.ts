import './screens.css';
import { SLOT_COUNT, deleteSlot, readSlot, type SaveData } from '../save/saveGame';
import { btn, div, span } from './dom';

export interface TitleHandlers {
  onNew(slot: number): void;
  onContinue(slot: number, data: SaveData): void;
}

export class TitleScreen {
  private root = div('screen title');

  constructor(private h: TitleHandlers) {
    document.body.appendChild(this.root);
    this.render();
  }

  private render(): void {
    this.root.replaceChildren();
    const title = document.createElement('h1');
    title.textContent = 'PRESCILIFE';
    const sub = document.createElement('p');
    sub.textContent = 'N E O L U N A';
    const slots = div('slots');
    for (let slot = 0; slot < SLOT_COUNT; slot++) {
      const data = readSlot(slot);
      const card = div('slot');
      if (data) {
        card.append(span(data.name), span(new Date(data.updatedAt).toLocaleDateString()));
        card.append(
          btn('Continue', () => this.h.onContinue(slot, data)),
          btn('Delete', () => {
            if (window.confirm(`Delete ${data.name}?`)) {
              deleteSlot(slot);
              this.render();
            }
          }),
        );
      } else {
        card.append(span(`Slot ${slot + 1}: empty`), btn('New game', () => this.h.onNew(slot)));
      }
      slots.append(card);
    }
    this.root.append(title, sub, slots);
  }

  destroy(): void {
    this.root.remove();
  }
}
