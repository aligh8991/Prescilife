import { Application } from 'pixi.js';
import { CONFIG, PALETTE } from './config';
import { SceneManager } from './SceneManager';
import type { GameContext } from './context';
import { DeviceGuard } from '../ui/DeviceGuard';
import { SettingsPanel } from '../ui/SettingsPanel';
import { TextureCache } from '../art/cache/TextureCache';
import { createApartmentScene } from '../scenes/ApartmentScene';
import { createCreatorScene } from '../scenes/CreatorScene';
import { createGalleryScene } from '../scenes/GalleryScene';
import { createGameScene } from '../scenes/GameScene';
import { createTitleScene } from '../scenes/TitleScene';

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

    const app = this.app;
    const guard = new DeviceGuard();
    const scenes = new SceneManager(app);
    const cache = new TextureCache();
    new SettingsPanel();

    const ctx: GameContext = {
      app,
      cache,
      scenes,
      nav: {
        title: () => scenes.go(createTitleScene(ctx)),
        creator: (slot) => scenes.go(createCreatorScene(ctx, slot)),
        apartment: () => scenes.go(createApartmentScene(ctx)),
        street: () => scenes.go(createGameScene(ctx)),
      },
    };

    if (new URLSearchParams(location.search).has('gallery')) {
      scenes.go(createGalleryScene(app, cache));
    } else {
      ctx.nav.title();
    }

    app.ticker.add((ticker) => {
      if (!guard.isBlocked()) scenes.update(ticker.deltaMS);
    });
    window.addEventListener('resize', () => scenes.layout());
  }
}
