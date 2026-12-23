import { Application } from 'pixi.js';
import { CONFIG, PALETTE } from './config';
import { DeviceGuard } from '../ui/DeviceGuard';
import { TextureCache } from '../art/cache/TextureCache';
import { createGalleryScene } from '../scenes/GalleryScene';

export class Game {
  private app = new Application();

  constructor(private root: HTMLElement) {}

  async start(): Promise<void> {
    await this.app.init({
      resizeTo: this.root,
      background: PALETTE.bg,
      antialias: false,
      resolution: Math.min(window.devicePixelRatio || 1, CONFIG.maxResolution),
      autoDensity: true,
    });
    this.root.appendChild(this.app.canvas);

    const guard = new DeviceGuard();
    const scene = createGalleryScene(this.app, new TextureCache());
    this.app.stage.addChild(scene.container);
    this.app.ticker.add((ticker) => {
      if (!guard.isBlocked()) scene.update(ticker.deltaMS);
    });
    window.addEventListener('resize', () => scene.layout());
  }
}
