import { Container, Graphics, Sprite } from 'pixi.js';
import { PALETTE } from '../core/config';
import { clockDay, clockHour, clockLabel, tickClock } from '../core/clock';
import type { GameContext } from '../core/context';
import type { Scene } from '../core/Scene';
import { characterTextures } from '../art/characters/frames';
import type { PixelBuffer } from '../art/primitives/PixelBuffer';
import { drawBench, drawNeonSign, drawNoodleStand, drawStreetLamp, drawVendingMachine } from '../art/props/props';
import { createMidwayMap } from '../data/maps/midway';
import { DEFAULT_APPEARANCE } from '../data/appearance';
import { NPCS, type DialogueChoice } from '../data/npcs';
import { Npc } from '../entities/Npc';
import { Player } from '../entities/Player';
import { Controls } from '../input/Controls';
import { followCamera, pixelScale, screenToTile } from '../render/camera';
import { addFriendship, friendship, markTalked } from '../save/progress';
import { persist, trySave } from '../save/session';
import { DialogueBox } from '../ui/DialogueBox';
import { Hud } from '../ui/Hud';
import { bakeGround } from '../world/groundRenderer';
import { findPath } from '../world/pathfinding';
import { TILE_SIZE, type PropKind } from '../world/WorldMap';

const VISIBLE_TILES_HIGH = 10;
const TALK_RANGE = 40;

const TALL: Partial<Record<PropKind, (seed: number) => PixelBuffer>> = {
  vending: drawVendingMachine,
  stand: drawNoodleStand,
  bench: drawBench,
  lamp: drawStreetLamp,
};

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
    const draw = TALL[p.kind];
    if (draw) {
      const sp = new Sprite(cache.get(`${p.kind}:${seed}`, () => draw(seed)));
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

  const camera = () => followCamera(app, world, scale, player.x, player.y - 16, map.pixelWidth, map.pixelHeight);

  const layout = () => {
    scale = pixelScale(app, VISIBLE_TILES_HIGH);
    world.scale.set(scale);
    controls.layout(app.screen.width, app.screen.height);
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
  };

  layout();
  return {
    container,
    update,
    layout,
    destroy: () => {
      controls.destroy();
      hud.destroy();
      box.destroy();
      persist();
    },
  };
}
