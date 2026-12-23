import './screens.css';
import { FURNITURE, FURNITURE_KINDS, type FurnitureKind } from '../data/furniture';
import { btn, div } from './dom';

export interface DecorateHandlers {
  onToggle(open: boolean): void;
  onPick(kind: FurnitureKind): void;
  onColor(): void;
  onRemove(): void;
  onFloorStyle(): void;
  onFloorColor(): void;
  onWallColor(): void;
}

export class DecoratePanel {
  private toggleBtn: HTMLButtonElement;
  private bar = div('deco-bar');
  private status = div('deco-status');

  constructor(private h: DecorateHandlers) {
    this.toggleBtn = btn('Decorate', () => this.setOpen(true), 'deco-btn');
    const catalog = div('deco-row');
    for (const kind of FURNITURE_KINDS) catalog.append(btn(FURNITURE[kind].label, () => h.onPick(kind)));
    const actions = div('deco-row');
    actions.append(
      btn('Color', () => h.onColor()),
      btn('Remove', () => h.onRemove()),
      btn('Floor', () => h.onFloorStyle()),
      btn('Floor tint', () => h.onFloorColor()),
      btn('Wall tint', () => h.onWallColor()),
      btn('Done', () => this.setOpen(false)),
    );
    this.bar.append(this.status, catalog, actions);
    document.body.append(this.toggleBtn, this.bar);
  }

  private setOpen(open: boolean): void {
    this.bar.classList.toggle('show', open);
    this.toggleBtn.style.display = open ? 'none' : 'block';
    this.h.onToggle(open);
  }

  setStatus(text: string): void {
    this.status.textContent = text;
  }

  destroy(): void {
    this.toggleBtn.remove();
    this.bar.remove();
  }
}
