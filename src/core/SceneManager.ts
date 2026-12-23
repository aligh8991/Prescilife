import type { Application } from 'pixi.js';
import type { Scene } from './Scene';

export class SceneManager {
  private current: Scene | null = null;

  constructor(private app: Application) {}

  go(scene: Scene): void {
    const old = this.current;
    if (old) {
      this.app.stage.removeChild(old.container);
      old.destroy?.();
      old.container.destroy({ children: true });
    }
    this.current = scene;
    this.app.stage.addChild(scene.container);
    scene.layout();
  }

  update(dtMs: number): void {
    this.current?.update(dtMs);
  }

  layout(): void {
    this.current?.layout();
  }
}
