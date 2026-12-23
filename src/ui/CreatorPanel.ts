import './screens.css';
import {
  HAIR_STYLE_COUNT,
  JACKET_STYLE_COUNT,
  randomCharacter,
  type CharacterOpts,
} from '../art/characters/character';
import { ACCENT_OPTIONS, CLOTH_OPTIONS, HAIR_OPTIONS, SKIN_OPTIONS } from '../data/appearance';
import { btn, div, hex, span } from './dom';

export interface CreatorOptions {
  initial: CharacterOpts;
  onChange(o: CharacterOpts): void;
  onConfirm(name: string, o: CharacterOpts): void;
  onBack(): void;
}

export class CreatorPanel {
  private root = div('creator');
  private body = div('creator-body');
  private o: CharacterOpts;
  private name = '';

  constructor(private h: CreatorOptions) {
    this.o = { ...h.initial };
    const foot = div('creator-foot');
    foot.append(
      btn('Back', () => h.onBack()),
      btn('Random', () => {
        this.o = randomCharacter(Math.floor(Math.random() * 1e9));
        this.emit();
      }),
      btn('Create', () => h.onConfirm(this.name, { ...this.o }), 'primary'),
    );
    this.root.append(this.body, foot);
    document.body.appendChild(this.root);
    this.render();
  }

  private row(label: string, control: HTMLElement): HTMLElement {
    const r = div('row');
    r.append(span(label), control);
    return r;
  }

  private stepper(get: () => number, count: number, set: (n: number) => void): HTMLElement {
    const w = div('stepper');
    w.append(
      btn('<', () => {
        set((get() + count - 1) % count);
        this.emit();
      }),
      span(`${get() + 1}/${count}`),
      btn('>', () => {
        set((get() + 1) % count);
        this.emit();
      }),
    );
    return w;
  }

  private swatches(colors: number[], current: number, set: (c: number) => void): HTMLElement {
    const w = div('swatches');
    for (const c of colors) {
      const b = btn('', () => {
        set(c);
        this.emit();
      }, c === current ? 'swatch on' : 'swatch');
      b.style.background = hex(c);
      w.append(b);
    }
    return w;
  }

  private toggle(get: () => boolean, set: (v: boolean) => void): HTMLElement {
    return btn(get() ? 'ON' : 'OFF', () => {
      set(!get());
      this.emit();
    });
  }

  private emit(): void {
    this.h.onChange({ ...this.o });
    this.render();
  }

  private render(): void {
    const top = this.body.scrollTop;
    const o = this.o;
    this.body.replaceChildren();
    const input = document.createElement('input');
    input.maxLength = 16;
    input.placeholder = 'Runner';
    input.value = this.name;
    input.addEventListener('input', () => {
      this.name = input.value;
    });
    this.body.append(
      this.row('Name', input),
      this.row('Hair style', this.stepper(() => o.hairStyle, HAIR_STYLE_COUNT, (n) => (o.hairStyle = n))),
      this.row('Hair color', this.swatches(HAIR_OPTIONS, o.hair, (c) => (o.hair = c))),
      this.row('Skin', this.swatches(SKIN_OPTIONS, o.skin, (c) => (o.skin = c))),
      this.row('Jacket style', this.stepper(() => o.jacketStyle, JACKET_STYLE_COUNT, (n) => (o.jacketStyle = n))),
      this.row('Jacket color', this.swatches(CLOTH_OPTIONS, o.jacket, (c) => (o.jacket = c))),
      this.row('Pants color', this.swatches(CLOTH_OPTIONS, o.pants, (c) => (o.pants = c))),
      this.row('Neon accent', this.swatches(ACCENT_OPTIONS, o.accent, (c) => (o.accent = c))),
      this.row('Cyber eye', this.toggle(() => o.cyberEye, (v) => (o.cyberEye = v))),
      this.row('Cyber arm', this.toggle(() => o.cyberArm, (v) => (o.cyberArm = v))),
    );
    this.body.scrollTop = top;
  }

  destroy(): void {
    this.root.remove();
  }
}
