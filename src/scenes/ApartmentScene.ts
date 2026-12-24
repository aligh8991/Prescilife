import { Container, Graphics, Sprite, type FederatedPointerEvent } from 'pixi.js';
import { PALETTE } from '../core/config';
import { clockLabel, tickClock } from '../core/clock';
import type { GameContext } from '../core/context';
import type { Scene } from '../core/Scene';
import { characterTextures } from '../art/characters/frames';
import { drawFurniture } from '../art/props/furniture';
import {
  FLOOR_COLORS,
  FLOOR_STYLE_COUNT,
  FURNITURE,
  ITEM_COLORS,
  WALL_COLORS,
  WALL_STYLE_COUNT,
  type FurnitureKind,
} from '../data/furniture';
import { Player } from '../entities/Player';
import { Controls } from '../input/Controls';
import { followCamera, pixelScale, screenToTile } from '../render/camera';
import type { HomeItem } from '../save/saveGame';
import { getSave, persist } from '../save/session';
import { DecoratePanel } from '../ui/DecoratePanel';
import { Hud } from '../ui/Hud';
import { bakeGround } from '../world/groundRenderer';
import { DOOR_TX, ROOM_H, buildRoomMap, canPlace, decorateRoom, itemAt, roomMakers } from '../world/home';
import { findPath } from '../world/pathfinding';
import { TILE_SIZE } from '../world/WorldMap';

const TILES_HIGH = 7;
const PANEL_HEIGHT = 96;

const cycle = (list: number[], current: number): number => list[(list.indexOf(current) + 1) % list.length]!;

export function createApartmentScene(ctx: GameContext): Scene {
  const { app, cache } = ctx;
  const save = getSave();
  const home = save.home;

  const container = new Container();
  container.eventMode = 'static';
  container.hitArea = app.screen;
  const world = new Container();
  world.sortableChildren = true;
  const ui = new Container();
  container.addChild(world, ui);

  let map = buildRoomMap(home);
  const ground = new Sprite();
  ground.zIndex = -1000;
  const highlight = new Graphics();
  highlight.zIndex = 9000;
  world.addChild(ground, highlight);
  let itemSprites: Sprite[] = [];

  const player = new Player(
    characterTextures(cache, save.appearance),
    (DOOR_TX + 1) * TILE_SIZE,
    (ROOM_H - 2) * TILE_SIZE + TILE_SIZE / 2,
  );
  world.addChild(player.sprite);

  const hud = new Hud();
  let decorating = false;
  let leaving = false;
  let placing: FurnitureKind | null = null;
  let selectedId: string | null = null;
  let newColor = ITEM_COLORS[0]!;
  let scale = 1;

  const selectedItem = (): HomeItem | null => home.items.find((i) => i.id === selectedId) ?? null;

  const drawHighlight = () => {
    highlight.clear();
    const item = selectedItem();
    if (!item) return;
    const d = FURNITURE[item.kind];
    highlight
      .rect(item.tx * TILE_SIZE, item.ty * TILE_SIZE, d.fw * TILE_SIZE, d.fh * TILE_SIZE)
      .stroke({ width: 2, color: PALETTE.cyan });
  };

  const rebuild = () => {
    map = buildRoomMap(home);
    const key = `room2:${home.floorStyle}:${home.floorColor}:${home.wallColor}:${home.wallStyle ?? 0}`;
    ground.texture = cache.getFromCanvas(key, () =>
      bakeGround(map, roomMakers(home), (g2d) => decorateRoom(g2d, home)),
    );
    for (const sp of itemSprites) {
      world.removeChild(sp);
      sp.destroy();
    }
    itemSprites = [];
    for (const item of home.items) {
      const def = FURNITURE[item.kind];
      const sp = new Sprite(cache.get(`furn:${item.kind}:${item.color}`, () => drawFurniture(item.kind, item.color)));
      if (def.placement === 'floor') {
        sp.anchor.set(0, 1);
        sp.position.set(item.tx * TILE_SIZE, (item.ty + def.fh) * TILE_SIZE);
        sp.zIndex = (item.ty + def.fh) * TILE_SIZE;
      } else {
        sp.position.set(item.tx * TILE_SIZE, item.ty * TILE_SIZE);
        sp.zIndex = def.placement === 'rug' ? -800 : -600;
      }
      world.addChild(sp);
      itemSprites.push(sp);
    }
    drawHighlight();
  };

  const camera = () => {
    const inset = decorating ? PANEL_HEIGHT : 0;
    const fx = decorating ? map.pixelWidth / 2 : player.x;
    const fy = decorating ? map.pixelHeight / 2 : player.y - 16;
    followCamera(app, world, scale, fx, fy, map.pixelWidth, map.pixelHeight, inset);
  };

  const layout = () => {
    const inset = decorating ? PANEL_HEIGHT : 0;
    scale = pixelScale(app, TILES_HIGH, app.screen.height - inset);
    world.scale.set(scale);
    controls.layout(app.screen.width, app.screen.height);
    camera();
  };

  const controls = new Controls(container, ui, (gx, gy) => {
    const target = screenToTile(world, scale, gx, gy);
    const path = findPath(map, player.tile(), target);
    if (path && path.length > 0) player.setPath(path);
  });

  const hint = 'Pick furniture to add, or tap an item to select it';

  const setDecorating = (open: boolean) => {
    decorating = open;
    placing = null;
    selectedId = null;
    controls.setEnabled(!open);
    player.setPath([]);
    drawHighlight();
    layout();
    if (!open) persist();
    panel.setStatus(hint);
  };

  const panel = new DecoratePanel({
    onToggle: setDecorating,
    onPick: (kind) => {
      placing = kind;
      selectedId = null;
      drawHighlight();
      panel.setStatus(`Tap a free tile to place: ${FURNITURE[kind].label}`);
    },
    onColor: () => {
      const sel = selectedItem();
      if (sel) {
        sel.color = cycle(ITEM_COLORS, sel.color);
        rebuild();
        persist();
      } else {
        newColor = cycle(ITEM_COLORS, newColor);
        panel.setStatus('Color for new items changed');
      }
    },
    onRemove: () => {
      const sel = selectedItem();
      if (!sel) return;
      home.items.splice(home.items.indexOf(sel), 1);
      selectedId = null;
      rebuild();
      persist();
      panel.setStatus('Removed');
    },
    onFloorStyle: () => {
      home.floorStyle = (home.floorStyle + 1) % FLOOR_STYLE_COUNT;
      rebuild();
      persist();
    },
    onFloorColor: () => {
      home.floorColor = cycle(FLOOR_COLORS, home.floorColor);
      rebuild();
      persist();
    },
    onWallColor: () => {
      home.wallColor = cycle(WALL_COLORS, home.wallColor);
      rebuild();
      persist();
    },
    onWallStyle: () => {
      home.wallStyle = ((home.wallStyle ?? 0) + 1) % WALL_STYLE_COUNT;
      rebuild();
      persist();
    },
  });
  panel.setStatus(hint);

  container.on('pointertap', (e: FederatedPointerEvent) => {
    if (!decorating) return;
    const { tx, ty } = screenToTile(world, scale, e.global.x, e.global.y);
    const standing = player.tile();
    if (placing) {
      if (canPlace(home, placing, tx, ty, null, standing)) {
        const item: HomeItem = { id: `i${home.nextId++}`, kind: placing, tx, ty, color: newColor };
        home.items.push(item);
        selectedId = item.id;
        placing = null;
        rebuild();
        persist();
        panel.setStatus('Placed. Tap a free tile to move it, or use Color / Remove');
      } else {
        panel.setStatus('Cannot place there');
      }
      return;
    }
    const hit = itemAt(home, tx, ty);
    if (hit) {
      selectedId = hit.id;
      drawHighlight();
      panel.setStatus(`${FURNITURE[hit.kind].label} selected. Tap a free tile to move it`);
      return;
    }
    const sel = selectedItem();
    if (sel && canPlace(home, sel.kind, tx, ty, sel.id, standing)) {
      sel.tx = tx;
      sel.ty = ty;
      rebuild();
      persist();
    } else {
      selectedId = null;
      drawHighlight();
      panel.setStatus(hint);
    }
  });

  const update = (dtMs: number) => {
    if (decorating) return;
    tickClock(dtMs);
    hud.setTime(clockLabel());
    player.update(dtMs, map, controls.stick);
    const tile = player.tile();
    if (!leaving && map.kindAt(tile.tx, tile.ty) === 'door') {
      leaving = true;
      ctx.nav.street();
      return;
    }
    camera();
  };

  rebuild();
  hud.setTime(clockLabel());
  layout();
  return {
    container,
    update,
    layout,
    destroy: () => {
      controls.destroy();
      panel.destroy();
      hud.destroy();
      persist();
    },
  };
}
