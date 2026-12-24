import { Container, Graphics, Sprite } from 'pixi.js';
import { PALETTE } from '../core/config';
import { clockDay, clockHour, clockLabel, tickClock } from '../core/clock';
import type { GameContext } from '../core/context';
import type { Scene } from '../core/Scene';
import { drawBuilding, zoneFor } from '../art/buildings/building';
import { drawLandmarkSpire } from '../art/buildings/landmark';
import { characterTextures } from '../art/characters/frames';
import type { PixelBuffer } from '../art/primitives/PixelBuffer';
import { drawBench, drawNoodleStand, drawStreetLamp, drawVendingMachine } from '../art/props/props';
import { drawCar, drawCrates, drawFountain, drawPlanter, drawTrash } from '../art/props/streetProps';
import { DEFAULT_APPEARANCE } from '../data/appearance';
import { MIDWAY_MANHOLES, MIDWAY_ROADS, createMidway, type BuildingPlacement } from '../data/maps/midway';
import { NPCS, type DialogueChoice } from '../data/npcs';
import { PROP_FOOT } from '../data/props';
import { Npc } from '../entities/Npc';
import { Player } from '../entities/Player';
import { Controls } from '../input/Controls';
import { followCamera, pixelScale, screenToTile } from '../render/camera';
import { StreetAnimation, makeBulbCanvas } from '../render/animated';
import { Lighting, makeGlowCanvas, makePuffCanvas } from '../render/lighting';
import { addFriendship, friendship, markTalked } from '../save/progress';
import { persist, trySave } from '../save/session';
import { ZOOM_TILES, getSettings, onSettingsChange } from '../save/settings';
import { DialogueBox } from '../ui/DialogueBox';
import { Hud } from '../ui/Hud';
import { STREET_MAKERS, bakeGround } from '../world/groundRenderer';
import { findPath } from '../world/pathfinding';
import { decorateGrounding, decorateLightSpill, decorateStreet } from '../world/streetDecor';
import { decorateReflections } from '../world/reflections';
import { TILE_SIZE, type PropKind } from '../world/WorldMap';

const TALK_RANGE = 40;

// Roof the landmark mast sits on: the north corporate block beside the central avenue.
const LANDMARK_TX = 21;
const LANDMARK_TY = 9;

const TALL: Partial<Record<PropKind, (seed: number) => PixelBuffer>> = {
  vending: drawVendingMachine,
  stand: drawNoodleStand,
  bench: drawBench,
  lamp: drawStreetLamp,
  fountain: drawFountain,
  car: drawCar,
  trash: drawTrash,
  crates: drawCrates,
  planter: drawPlanter,
};

// Overhead cables always run wall to wall between two buildings that face each other
// across a narrow gap, so nothing is left hanging over the street unattached.
// x1, y1, x2, y2, sag (pixels).
function buildCables(buildings: BuildingPlacement[]): Array<[number, number, number, number, number]> {
  const out: Array<[number, number, number, number, number]> = [];
  const solid = buildings.filter((b) => b.kind !== 'gate');
  for (const a of solid) {
    const aRight = (a.tx + a.w) * TILE_SIZE;
    const aBottom = (a.ty + a.h) * TILE_SIZE;
    let best: BuildingPlacement | null = null;
    for (const b of solid) {
      if (b === a) continue;
      const gap = b.tx - (a.tx + a.w);
      if (gap < 1 || gap > 5) continue;
      if (!(a.ty < b.ty + b.h && b.ty < a.ty + a.h)) continue;
      if (!best || b.tx < best.tx) best = b;
    }
    if (!best) continue;
    const bLeft = best.tx * TILE_SIZE;
    const bBottom = (best.ty + best.h) * TILE_SIZE;
    const y = Math.min(aBottom, bBottom) - 44;
    const top = Math.max(a.ty, best.ty) * TILE_SIZE;
    if (y < top + 24) continue;
    out.push([aRight, y, bLeft, y + 6, 12 + ((a.tx * 5 + best.ty) % 8)]);
  }
  return out.slice(0, 18);
}

function drawCables(g: Graphics, cables: Array<[number, number, number, number, number]>): void {
  const steps = 24;
  for (const [x1, y1, x2, y2, sag] of cables) {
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
    cache.getFromCanvas('ground:midway:v8', () =>
      bakeGround(map, STREET_MAKERS, (g2d) => {
        decorateStreet(g2d, map, MIDWAY_ROADS, MIDWAY_MANHOLES);
        decorateGrounding(g2d, buildings);
        decorateLightSpill(g2d, map, buildings);
        decorateReflections(g2d, map, buildings, map.props);
      }),
    ),
  );
  ground.zIndex = -1000;
  world.addChild(ground);

  for (const bd of buildings) {
    const seed = bd.tx * 7 + bd.ty * 13;
    const zone = zoneFor(bd.ty);
    const sp = new Sprite(
      cache.get(`bld:${bd.kind}:${bd.w}x${bd.h}:${seed}:${zone}`, () =>
        drawBuilding({ kind: bd.kind, w: bd.w, h: bd.h, seed, doorTx: bd.doorTx, zone }),
      ),
    );
    sp.position.set(bd.tx * TILE_SIZE, bd.ty * TILE_SIZE);
    sp.zIndex = (bd.ty + bd.h) * TILE_SIZE;
    world.addChild(sp);

    // The landmark mast tops the tallest corporate block, so every street has the
    // same fixed point to navigate by.
    if (bd.kind === 'corp' && bd.tx === LANDMARK_TX && bd.ty === LANDMARK_TY) {
      const mast = new Sprite(cache.get('landmark:spire', () => drawLandmarkSpire(7)));
      mast.anchor.set(0.5, 1);
      mast.position.set((bd.tx + bd.w / 2) * TILE_SIZE, bd.ty * TILE_SIZE + 22);
      mast.zIndex = (bd.ty + bd.h) * TILE_SIZE + 1;
      world.addChild(mast);
    }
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
  drawCables(cables, buildCables(buildings));
  cables.zIndex = 8500;
  world.addChild(cables);

  const anim = new StreetAnimation(
    cache.getFromCanvas('light:bulb', makeBulbCanvas),
    buildings,
    map.props,
    getSettings().quality,
  );
  anim.layer.zIndex = 8400;
  world.addChild(anim.layer);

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
    anim.update(dtMs);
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
    anim.setQuality(s.quality);
    layout();
  });
  return {
    container,
    update,
    layout,
    destroy: () => {
      offSettings();
      anim.destroy();
      lighting.destroy();
      controls.destroy();
      hud.destroy();
      box.destroy();
      persist();
    },
  };
}
