import type { Application } from 'pixi.js';
import type { TextureCache } from '../art/cache/TextureCache';
import type { SceneManager } from './SceneManager';

export interface Navigation {
  title(): void;
  creator(slot: number): void;
  apartment(): void;
  street(): void;
}

export interface GameContext {
  app: Application;
  cache: TextureCache;
  scenes: SceneManager;
  nav: Navigation;
}
