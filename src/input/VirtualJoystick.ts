import { Container, Graphics } from 'pixi.js';
import { PALETTE } from '../core/config';

const RADIUS = 52;

export class VirtualJoystick {
  readonly container = new Container();
  readonly vector = { x: 0, y: 0 };
  private base = new Graphics();
  private knob = new Graphics();
  private pointerId: number | null = null;
  private cx = RADIUS + 36;
  private cy = 0;

  constructor() {
    this.base
      .circle(0, 0, RADIUS)
      .fill({ color: PALETTE.indigo, alpha: 0.45 })
      .stroke({ width: 2, color: PALETTE.cyan, alpha: 0.8 });
    this.knob.circle(0, 0, RADIUS * 0.45).fill({ color: PALETTE.magenta, alpha: 0.7 });
    this.container.addChild(this.base, this.knob);
  }

  layout(_width: number, height: number): void {
    this.cx = RADIUS + 36;
    this.cy = height - RADIUS - 30;
    this.base.position.set(this.cx, this.cy);
    this.reset();
  }

  setVisible(visible: boolean): void {
    this.container.visible = visible;
    if (!visible) {
      this.pointerId = null;
      this.reset();
    }
  }

  begin(id: number, x: number, y: number): boolean {
    if (this.pointerId !== null) return false;
    if (Math.hypot(x - this.cx, y - this.cy) > RADIUS * 1.6) return false;
    this.pointerId = id;
    this.move(id, x, y);
    return true;
  }

  move(id: number, x: number, y: number): void {
    if (id !== this.pointerId) return;
    const dx = x - this.cx;
    const dy = y - this.cy;
    const len = Math.hypot(dx, dy);
    const k = len > RADIUS ? RADIUS / len : 1;
    this.knob.position.set(this.cx + dx * k, this.cy + dy * k);
    this.vector.x = (dx * k) / RADIUS;
    this.vector.y = (dy * k) / RADIUS;
  }

  end(id: number): void {
    if (id !== this.pointerId) return;
    this.pointerId = null;
    this.reset();
  }

  private reset(): void {
    this.knob.position.set(this.cx, this.cy);
    this.vector.x = 0;
    this.vector.y = 0;
  }
}
