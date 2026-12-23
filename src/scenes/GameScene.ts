import { Container, Graphics, Sprite, type Application, type FederatedPointerEvent } from 'pixi.js';
import { PALETTE } from '../core/config';
import type { Scene } from '../core/Scene';
import type { TextureCache } from '../art/cache/TextureCache';
import { drawCharacter, randomCharacter } from '../art/characters/character';
import { drawNeonSign, drawVendingMachine } from '../art/props/props';
import { createMidwayMap } from '../data/maps/midway';
import { Player } from '../entities/Player';
import { VirtualJoystick } from '../input/VirtualJoystick';
import { getSettings, onSettingsChange } from '../save/settings';
import { bakeGround } from '../world/groundRenderer';
import { findPath } from '../world/pathfinding';
import { TILE_SIZE } from '../world/WorldMap';

const VISIBLE_TILES_HIGH = 10;
const NO_STICK = { x: 0, y: 0 };

const clampAxis = (pos: number, view: number, size: number): number =>
  size <= view ? size / 2 : Math.min(Math.max(pos, view / 2), size - view / 2);

export function createGameScene(app: Application, cache: TextureCache): Scene {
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
    } else {
      const sp = new Sprite(cache.get(`sign:${seed}`, () => drawNeonSign(seed)));
      sp.position.set(p.tx * TILE_SIZE, p.ty * TILE_SIZE);
      sp.zIndex = -500;
      world.addChild(sp);
    }
  }

  const player = new Player(
    cache.get('player', () => drawCharacter(randomCharacter(7))),
    20 * TILE_SIZE,
    10 * TILE_SIZE + TILE_SIZE / 2,
  );
  world.addChild(player.sprite);

  const marker = new Graphics();
  marker.circle(0, 0, 10).stroke({ width: 2, color: PALETTE.cyan });
  marker.circle(0, 0, 3).fill({ color: PALETTE.magenta });
  marker.zIndex = 5;
  marker.visible = false;
  world.addChild(marker);

  const joystick = new VirtualJoystick();
  ui.addChild(joystick.container);

  let scale = 1;
  let t = 0;

  const applyMode = () => joystick.setVisible(getSettings().controlMode === 'joystick');
  onSettingsChange(applyMode);

  container.on('pointerdown', (e: FederatedPointerEvent) => {
    if (getSettings().controlMode === 'joystick') joystick.begin(e.pointerId, e.global.x, e.global.y);
  });
  container.on('globalpointermove', (e: FederatedPointerEvent) => {
    joystick.move(e.pointerId, e.global.x, e.global.y);
  });
  container.on('pointerup', (e: FederatedPointerEvent) => joystick.end(e.pointerId));
  container.on('pointerupoutside', (e: FederatedPointerEvent) => joystick.end(e.pointerId));
  container.on('pointertap', (e: FederatedPointerEvent) => {
    if (getSettings().controlMode !== 'tap') return;
    const wx = (e.global.x - world.x) / scale;
    const wy = (e.global.y - world.y) / scale;
    const target = { tx: Math.floor(wx / TILE_SIZE), ty: Math.floor(wy / TILE_SIZE) };
    const path = findPath(map, player.tile(), target);
    if (path && path.length > 0) player.setPath(path);
  });

  const applyCamera = () => {
    const res = app.renderer.resolution;
    const w = app.screen.width;
    const h = app.screen.height;
    const cx = clampAxis(player.x, w / scale, map.pixelWidth);
    const cy = clampAxis(player.y - 16, h / scale, map.pixelHeight);
    world.position.set(Math.round((w / 2 - cx * scale) * res) / res, Math.round((h / 2 - cy * scale) * res) / res);
  };

  const layout = () => {
    const res = app.renderer.resolution;
    const device = Math.max(1, Math.floor((app.screen.height * res) / (TILE_SIZE * VISIBLE_TILES_HIGH)));
    scale = device / res;
    world.scale.set(scale);
    joystick.layout(app.screen.width, app.screen.height);
    applyMode();
    applyCamera();
  };

  const update = (dtMs: number) => {
    t += dtMs / 1000;
    const stick = getSettings().controlMode === 'joystick' ? joystick.vector : NO_STICK;
    player.update(dtMs, map, stick);
    const end = player.pathEnd();
    marker.visible = end !== null;
    if (end) {
      marker.position.set(end.tx * TILE_SIZE + TILE_SIZE / 2, end.ty * TILE_SIZE + TILE_SIZE / 2);
      marker.alpha = 0.6 + 0.4 * Math.sin(t * 6);
    }
    applyCamera();
  };

  layout();
  return { container, update, layout };
}
