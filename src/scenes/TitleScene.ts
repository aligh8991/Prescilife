import { Container } from 'pixi.js';
import type { GameContext } from '../core/context';
import type { Scene } from '../core/Scene';
import { startSession } from '../save/session';
import { TitleScreen } from '../ui/TitleScreen';

export function createTitleScene(ctx: GameContext): Scene {
  const container = new Container();
  const screen = new TitleScreen({
    onNew: (slot) => ctx.nav.creator(slot),
    onContinue: (slot, data) => {
      startSession(slot, data);
      ctx.nav.apartment();
    },
  });
  return { container, update() {}, layout() {}, destroy: () => screen.destroy() };
}
