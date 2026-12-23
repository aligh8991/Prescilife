import type { Container, FederatedPointerEvent } from 'pixi.js';
import { getSettings, onSettingsChange, type ControlMode } from '../save/settings';
import { VirtualJoystick } from './VirtualJoystick';

const NO_STICK = { x: 0, y: 0 };

export class Controls {
  readonly joystick = new VirtualJoystick();
  private enabled = true;
  private off: () => void;

  constructor(
    container: Container,
    ui: Container,
    onTap: (gx: number, gy: number) => void,
  ) {
    ui.addChild(this.joystick.container);
    container.on('pointerdown', (e: FederatedPointerEvent) => {
      if (this.active('joystick')) this.joystick.begin(e.pointerId, e.global.x, e.global.y);
    });
    container.on('globalpointermove', (e: FederatedPointerEvent) => {
      this.joystick.move(e.pointerId, e.global.x, e.global.y);
    });
    container.on('pointerup', (e: FederatedPointerEvent) => this.joystick.end(e.pointerId));
    container.on('pointerupoutside', (e: FederatedPointerEvent) => this.joystick.end(e.pointerId));
    container.on('pointertap', (e: FederatedPointerEvent) => {
      if (this.active('tap')) onTap(e.global.x, e.global.y);
    });
    this.off = onSettingsChange(() => this.refresh());
    this.refresh();
  }

  private active(mode: ControlMode): boolean {
    return this.enabled && getSettings().controlMode === mode;
  }

  private refresh(): void {
    this.joystick.setVisible(this.active('joystick'));
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.refresh();
  }

  get stick(): { x: number; y: number } {
    return this.active('joystick') ? this.joystick.vector : NO_STICK;
  }

  layout(width: number, height: number): void {
    this.joystick.layout(width, height);
  }

  destroy(): void {
    this.off();
  }
}
