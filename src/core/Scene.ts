import type { Container } from 'pixi.js';

export interface Scene {
  container: Container;
  update(dtMs: number): void;
  layout(): void;
  destroy?(): void;
}
