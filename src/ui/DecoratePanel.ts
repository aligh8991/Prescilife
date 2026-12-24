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
  onWallStyle(): void;
}

type Tab = 'furniture' | 'decor' | 'room';

const TABS: Array<[Tab, string]> = [
  ['furniture', 'Furniture'],
  ['decor', 'Decor'],
  ['room', 'Room'],
];

export class DecoratePanel {
  private toggleBtn: HTMLButtonElement;
  private bar = div('deco-bar');
  private status = div('deco-status');
  private content = div('deco-row');
  private tab: Tab = 'furniture';
  private tabButtons = new Map<Tab, HTMLButtonElement>();

  constructor(private h: DecorateHandlers) {
    this.toggleBtn = btn('Decorate', () => this.setOpen(true), 'deco-btn');
    const head = div('deco-row deco-head');
    for (const [tab, label] of TABS) {
      const b = btn(label, () => {
        this.tab = tab;
        this.renderTab();
      }, 'tab');
      this.tabButtons.set(tab, b);
      head.append(b);
    }
    head.append(
      div('deco-spacer'),
      btn('Color', () => this.h.onColor()),
      btn('Remove', () => this.h.onRemove()),
      btn('Done', () => this.setOpen(false), 'primary'),
    );
    this.bar.append(this.status, head, this.content);
    document.body.append(this.toggleBtn, this.bar);
    this.renderTab();
  }

  private renderTab(): void {
    for (const [tab, b] of this.tabButtons) b.classList.toggle('on', tab === this.tab);
    this.content.replaceChildren();
    if (this.tab === 'room') {
      this.content.append(
        btn('Floor style', () => this.h.onFloorStyle()),
        btn('Floor tint', () => this.h.onFloorColor()),
        btn('Wall style', () => this.h.onWallStyle()),
        btn('Wall tint', () => this.h.onWallColor()),
      );
      return;
    }
    for (const kind of FURNITURE_KINDS) {
      if (FURNITURE[kind].category !== this.tab) continue;
      this.content.append(btn(FURNITURE[kind].label, () => this.h.onPick(kind)));
    }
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
