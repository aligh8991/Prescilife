import { Container, Graphics, Sprite } from 'pixi.js';
import { PALETTE } from '../core/config';
import type { GameContext } from '../core/context';
import type { Scene } from '../core/Scene';
import { characterTextures } from '../art/characters/frames';
import { drawNeonSign, drawVendingMachine } from '../art/props/props';
import { createMidwayMap } from '../data/maps/midway';
import { DEFAULT_APPEARANCE } from '../data/appearance';
import { Player } from '../entities/Player';
import { Controls } from '../input/Controls';
import { followCamera, pixelScale, screenToTile } from '../render/camera';
import { trySave } from '../save/session';
import { bakeGround } from '../world/groundRenderer';
import { findPath } from '../world/pathfinding';
import { TILE_SIZE } from '../world/WorldMap';

const VISIBLE_TILES_HIGH = 10;

export function createGameScene(ctx: GameContext): Scene {
  const { app, cache } = ctx;
  const map = createMidwayMap();
  const container = new Container();
  container.eventMode = 'static';
  container.hitArea = app.screen;

  const world = new Container();
  world.sortableChildren = true;
  const ui = new Container();
  container.addChild(world, ui);

  const ground = new Sprite(cache.getFromCanvas('ground:midway', () => bakeGround(map)));
  ground.zIndex = -1000;
  world.addChild(ground);

  for (const p of map.props) {
    const seed = p.tx * 31 + p.ty;
    if (p.kind === 'vending') {
      const sp = new Sprite(cache.get(`vending:${seed}`, () => drawVendingMachine(seed)));
      sp.anchor.set(0, 1);
      sp.position.set(p.tx * TILE_SIZE, (p.ty + 1) * TILE_SIZE);
      sp.zIndex = (p.ty + 1) * TILE_SIZE;
      world.addChild(sp);
    } else if (p.kind === 'sign') {
      const sp = new Sprite(cache.get(`sign:${seed}`, () => drawNeonSign(seed)));
      sp.position.set(p.tx * TILE_SIZE, p.ty * TILE_SIZE);
      sp.zIndex = -500;
      world.addChild(sp);
    }
  }

  const appearance = trySave()?.appearance ?? DEFAULT_APPEARANCE;
  const player = new Player(characterTextures(cache, appearance), 9 * TILE_SIZE, 9 * TILE_SIZE + TILE_SIZE / 2);
  world.addChild(player.sprite);

  const marker = new Graphics();
  marker.circle(0, 0, 10).stroke({ width: 2, color: PALETTE.cyan });
  marker.circle(0, 0, 3).fill({ color: PALETTE.magenta });
  marker.zIndex = 5;
  marker.visible = false;
  world.addChild(marker);

  let scale = 1;
  let t = 0;
  let leaving = false;

  const controls = new Controls(container, ui, (gx, gy) => {
    const target = screenToTile(world, scale, gx, gy);
    const path = findPath(map, player.tile(), target);
    if (path && path.length > 0) player.setPath(path);
  });

  const camera = () => followCamera(app, world, scale, player.x, player.y - 16, map.pixelWidth, map.pixelHeight);

  const layout = () => {
    scale = pixelScale(app, VISIBLE_TILES_HIGH);
    world.scale.set(scale);
    controls.layout(app.screen.width, app.screen.height);
    camera();
  };

  const update = (dtMs: number) => {
    t += dtMs / 1000;
    player.update(dtMs, map, controls.stick);
    const tile = player.tile();
    if (!leaving && map.kindAt(tile.tx, tile.ty) === 'door') {
      leaving = true;
      ctx.nav.apartment();
      return;
    }
    const end = player.pathEnd();
    marker.visible = end !== null;
    if (end) {
      marker.position.set(end.tx * TILE_SIZE + TILE_SIZE / 2, end.ty * TILE_SIZE + TILE_SIZE / 2);
      marker.alpha = 0.6 + 0.4 * Math.sin(t * 6);
    }
    camera();
  };

  layout();
  return { container, update, layout, destroy: () => controls.destroy() };
}
