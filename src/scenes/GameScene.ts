import { Container, Graphics, Sprite } from 'pixi.js';
import { PALETTE } from '../core/config';
import { clockDay, clockHour, clockLabel, tickClock } from '../core/clock';
import type { GameContext } from '../core/context';
import type { Scene } from '../core/Scene';
import { drawBuilding } from '../art/buildings/building';
import { characterTextures } from '../art/characters/frames';
import type { PixelBuffer } from '../art/primitives/PixelBuffer';
import { drawBench, drawNoodleStand, drawStreetLamp, drawVendingMachine } from '../art/props/props';
import { drawCar, drawCrates, drawFountain, drawTrash } from '../art/props/streetProps';
import { DEFAULT_APPEARANCE } from '../data/appearance';
import { MIDWAY_MANHOLES, MIDWAY_ROADS, createMidway } from '../data/maps/midway';
import { NPCS, type DialogueChoice } from '../data/npcs';
import { PROP_FOOT } from '../data/props';
import { Npc } from '../entities/Npc';
import { Player } from '../entities/Player';
import { Controls } from '../input/Controls';
import { followCamera, pixelScale, screenToTile } from '../render/camera';
import { Lighting, makeGlowCanvas, makePuffCanvas } from '../render/lighting';
import { addFriendship, friendship, markTalked } from '../save/progress';
import { persist, trySave } from '../save/session';
import { ZOOM_TILES, getSettings, onSettingsChange } from '../save/settings';
import { DialogueBox } from '../ui/DialogueBox';
import { Hud } from '../ui/Hud';
import { STREET_MAKERS, bakeGround } from '../world/groundRenderer';
import { findPath } from '../world/pathfinding';
import { decorateStreet } from '../world/streetDecor';
import { TILE_SIZE, type PropKind } from '../world/WorldMap';

const TALK_RANGE = 40;

const TALL: Partial<Record<PropKind, (seed: number) => PixelBuffer>> = {
  vending: drawVendingMachine,
  stand: drawNoodleStand,
  bench: drawBench,
  lamp: drawStreetLamp,
  fountain: drawFountain,
  car: drawCar,
  trash: drawTrash,
  crates: drawCrates,
};

// Overhead cables strung across the street gaps: x1, y1, x2, y2, sag (pixels).
const CABLES: Array<[number, number, number, number, number]> = [
  [480, 905, 736, 915, 14],
  [1152, 900, 1408, 912, 16],
  [1824, 905, 2048, 915, 14],
  [480, 420, 736, 430, 14],
  [1824, 420, 2048, 428, 14],
  [480, 1475, 736, 1485, 14],
  [1824, 1475, 2048, 1485, 14],
];

function drawCables(g: Graphics): void {
  const steps = 24;
  for (const [x1, y1, x2, y2, sag] of CABLES) {
    g.moveTo(x1, y1);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      g.lineTo(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t));
    }
    g.stroke({ width: 1.5, color: 0x07041a, alpha: 0.9 });
    for (let i = 3; i < steps; i += 6) {
      const t = i / steps;
      g.circle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t), 1.8).fill({
        color: i % 12 === 3 ? PALETTE.magenta : PALETTE.cyan,
      });
    }
  }
}

export function createGameScene(ctx: GameContext): Scene {
  const { app, cache } = ctx;
  const { map, buildings } = createMidway();
  const container = new Container();
  container.eventMode = 'static';
  container.hitArea = app.screen;

  const world = new Container();
  world.sortableChildren = true;
  const ui = new Container();
  container.addChild(world, ui);

  const lighting = new Lighting(
    cache.getFromCanvas('light:glow', makeGlowCanvas),
    cache.getFromCanvas('light:puff', makePuffCanvas),
    buildings,
    map.props,
    getSettings().quality,
  );
  container.addChildAt(lighting.overlay, 1);
  container.addChildAt(lighting.glow, 2);

  const ground = new Sprite(
    cache.getFromCanvas('ground:midway:v4', () =>
      bakeGround(map, STREET_MAKERS, (g2d) => decorateStreet(g2d, map, MIDWAY_ROADS, MIDWAY_MANHOLES)),
    ),
  );
  ground.zIndex = -1000;
  world.addChild(ground);

  for (const bd of buildings) {
    const seed = bd.tx * 7 + bd.ty * 13;
    const sp = new Sprite(
      cache.get(`bld:${bd.kind}:${bd.w}x${bd.h}:${seed}`, () =>
        drawBuilding({ kind: bd.kind, w: bd.w, h: bd.h, seed, doorTx: bd.doorTx }),
      ),
    );
    sp.position.set(bd.tx * TILE_SIZE, bd.ty * TILE_SIZE);
    sp.zIndex = (bd.ty + bd.h) * TILE_SIZE;
    world.addChild(sp);
  }

  for (const p of map.props) {
    const draw = TALL[p.kind];
    if (!draw) continue;
    const seed = p.tx * 31 + p.ty;
    const fh = PROP_FOOT[p.kind]?.h ?? 1;
    const sp = new Sprite(cache.get(`${p.kind}:${seed}`, () => draw(seed)));
    sp.anchor.set(0, 1);
    sp.position.set(p.tx * TILE_SIZE, (p.ty + fh) * TILE_SIZE);
    sp.zIndex = (p.ty + fh) * TILE_SIZE;
    world.addChild(sp);
  }

  const cables = new Graphics();
  drawCables(cables);
  cables.zIndex = 8500;
  world.addChild(cables);

  const appearance = trySave()?.appearance ?? DEFAULT_APPEARANCE;
  const player = new Player(characterTextures(cache, appearance), 6 * TILE_SIZE, 25 * TILE_SIZE + TILE_SIZE / 2);
  world.addChild(player.sprite);

  const npcs = NPCS.map((def) => new Npc(def, characterTextures(cache, def.appearance)));
  for (const npc of npcs) {
    world.addChild(npc.body.sprite);
    npc.refresh(clockHour(), map, true);
  }

  const marker = new Graphics();
  marker.circle(0, 0, 10).stroke({ width: 2, color: PALETTE.cyan });
  marker.circle(0, 0, 3).fill({ color: PALETTE.magenta });
  marker.zIndex = 5;
  marker.visible = false;
  world.addChild(marker);

  const hud = new Hud();
  const box = new DialogueBox();
  let scale = 1;
  let t = 0;
  let leaving = false;
  let talking = false;

  const controls = new Controls(container, ui, (gx, gy) => {
    const target = screenToTile(world, scale, gx, gy);
    const path = findPath(map, player.tile(), target);
    if (path && path.length > 0) player.setPath(path);
  });

  const endTalk = () => {
    talking = false;
    box.hide();
    controls.setEnabled(true);
  };

  const startTalk = (npc: Npc) => {
    talking = true;
    controls.setEnabled(false);
    player.setPath([]);
    hud.setTalk(null);
    const def = npc.def;
    if (markTalked(def.id, clockDay())) addFriendship(def.id, 1);
    const show = (id: string) => {
      const node = def.dialogue[id];
      if (!node) {
        endTalk();
        return;
      }
      const choices: DialogueChoice[] = node.choices ?? [{ label: 'Close' }];
      box.show(def.name, node.text, choices.map((c) => c.label), (i) => {
        const choice = choices[i];
        if (choice?.friendship) addFriendship(def.id, choice.friendship);
        if (choice?.next) show(choice.next);
        else endTalk();
      });
    };
    show(def.start(clockHour(), friendship(def.id)));
  };

  const camera = () => {
    followCamera(app, world, scale, player.x, player.y - 16, map.pixelWidth, map.pixelHeight);
    lighting.sync(world);
  };

  const layout = () => {
    scale = pixelScale(app, ZOOM_TILES[getSettings().zoom]);
    world.scale.set(scale);
    controls.layout(app.screen.width, app.screen.height);
    lighting.layout(app.screen.width, app.screen.height);
    camera();
  };

  const update = (dtMs: number) => {
    if (talking) return;
    t += dtMs / 1000;
    tickClock(dtMs);
    hud.setTime(clockLabel());
    player.update(dtMs, map, controls.stick);
    const tile = player.tile();
    if (!leaving && map.kindAt(tile.tx, tile.ty) === 'door') {
      leaving = true;
      ctx.nav.apartment();
      return;
    }

    const hour = clockHour();
    let nearest: Npc | null = null;
    let best = TALK_RANGE;
    for (const npc of npcs) {
      npc.refresh(hour, map, false);
      npc.update(dtMs, map);
      if (!npc.present) continue;
      const d = Math.hypot(npc.body.x - player.x, npc.body.y - player.y);
      if (d < best) {
        best = d;
        nearest = npc;
      }
    }
    if (nearest) {
      const target = nearest;
      hud.setTalk(target.def.name, () => startTalk(target));
    } else {
      hud.setTalk(null);
    }

    const end = player.pathEnd();
    marker.visible = end !== null;
    if (end) {
      marker.position.set(end.tx * TILE_SIZE + TILE_SIZE / 2, end.ty * TILE_SIZE + TILE_SIZE / 2);
      marker.alpha = 0.6 + 0.4 * Math.sin(t * 6);
    }
    camera();
    lighting.update(dtMs, hour, {
      l: -world.x / scale,
      t: -world.y / scale,
      r: (app.screen.width - world.x) / scale,
      b: (app.screen.height - world.y) / scale,
    });
  };

  layout();
  const offSettings = onSettingsChange((s) => {
    lighting.setQuality(s.quality);
    layout();
  });
  return {
    container,
    update,
    layout,
    destroy: () => {
      offSettings();
      lighting.destroy();
      controls.destroy();
      hud.destroy();
      box.destroy();
      persist();
    },
  };
}
