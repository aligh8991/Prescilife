import { Application } from 'pixi.js';
import { CONFIG, PALETTE } from './config';
import { createTitleScene } from '../render/titleScene';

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

    const title = createTitleScene(this.app);
    this.app.stage.addChild(title.container);
    this.app.ticker.add((ticker) => title.update(ticker.deltaMS));
    window.addEventListener('resize', () => title.layout());
  }
}
