import { Container, Graphics, Sprite } from 'pixi.js';
import { PALETTE } from '../core/config';
import type { GameContext } from '../core/context';
import type { Scene } from '../core/Scene';
import { DIRS, type CharacterOpts } from '../art/characters/character';
import { characterTextures } from '../art/characters/frames';
import { DEFAULT_APPEARANCE } from '../data/appearance';
import { createSave, writeSlot } from '../save/saveGame';
import { startSession } from '../save/session';
import { CreatorPanel } from '../ui/CreatorPanel';

export function createCreatorScene(ctx: GameContext, slot: number): Scene {
  const { app, cache } = ctx;
  let opts: CharacterOpts = { ...DEFAULT_APPEARANCE };
  let getTex = characterTextures(cache, opts);
  let dirIndex = 0;
  let t = 0;

  const container = new Container();
  container.eventMode = 'static';
  container.hitArea = app.screen;
  const pedestal = new Graphics();
  const sprite = new Sprite();
  sprite.anchor.set(0.5, 1);
  container.addChild(pedestal, sprite);
  container.on('pointertap', () => {
    dirIndex = (dirIndex + 1) % DIRS.length;
  });

  const panel = new CreatorPanel({
    initial: opts,
    onChange: (o) => {
      opts = o;
      getTex = characterTextures(cache, opts);
    },
    onConfirm: (name, o) => {
      const data = createSave(name.trim() || 'Runner', o);
      writeSlot(slot, data);
      startSession(slot, data);
      ctx.nav.apartment();
    },
    onBack: () => ctx.nav.title(),
  });

  const layout = () => {
    const res = app.renderer.resolution;
    const w = app.screen.width;
    const h = app.screen.height;
    const device = Math.max(2, Math.floor((h * res * 0.6) / 48));
    const s = device / res;
    const cx = Math.min(w * 0.27, w - 440);
    const bottom = h * 0.5 + (48 * s) / 2;
    sprite.scale.set(s);
    sprite.position.set(Math.round(cx), Math.round(bottom));
    pedestal.clear();
    pedestal
      .ellipse(cx, bottom - 2, 18 * s, 5 * s)
      .fill({ color: PALETTE.indigo, alpha: 0.8 })
      .stroke({ width: 2, color: PALETTE.magenta });
  };

  const update = (dtMs: number) => {
    t += dtMs / 1000;
    sprite.texture = getTex(DIRS[dirIndex]!, 1 + (Math.floor(t * 8) % 4));
  };

  layout();
  return { container, update, layout, destroy: () => panel.destroy() };
}
