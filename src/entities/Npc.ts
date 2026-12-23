import type { CharacterTextures } from '../art/characters/frames';
import type { NpcDef, ScheduleEntry } from '../data/npcs';
import { findPath } from '../world/pathfinding';
import { TILE_SIZE, type TileCoord, type WorldMap } from '../world/WorldMap';
import { Player } from './Player';

const NO_STICK = { x: 0, y: 0 };

const inRange = (e: ScheduleEntry, hour: number): boolean =>
  e.from <= e.to ? hour >= e.from && hour < e.to : hour >= e.from || hour < e.to;

export class Npc {
  readonly body: Player;
  present = false;
  private entryIndex = -2;
  private patrolIdx = 0;
  private waitMs = 0;

  constructor(
    readonly def: NpcDef,
    textures: CharacterTextures,
  ) {
    this.body = new Player(textures, 0, 0);
    this.body.speed = 60;
    this.body.sprite.visible = false;
  }

  private goTo(map: WorldMap, target: TileCoord): void {
    const path = findPath(map, this.body.tile(), target);
    if (path) this.body.setPath(path);
  }

  refresh(hour: number, map: WorldMap, snap: boolean): void {
    const idx = this.def.schedule.findIndex((e) => inRange(e, hour));
    if (idx === this.entryIndex && !snap) return;
    this.entryIndex = idx;
    if (idx < 0) {
      this.present = false;
      this.body.sprite.visible = false;
      this.body.setPath([]);
      return;
    }
    const entry = this.def.schedule[idx]!;
    const target = entry.patrol?.[0] ?? entry.spot;
    this.patrolIdx = 0;
    if (!this.present || snap) {
      this.body.place(target.tx * TILE_SIZE + TILE_SIZE / 2, target.ty * TILE_SIZE + TILE_SIZE / 2);
      this.present = true;
      this.body.sprite.visible = true;
    } else {
      this.goTo(map, target);
    }
  }

  update(dtMs: number, map: WorldMap): void {
    if (!this.present) return;
    const entry = this.def.schedule[this.entryIndex];
    if (entry?.patrol && this.body.pathEnd() === null) {
      this.waitMs += dtMs;
      if (this.waitMs > 2500) {
        this.waitMs = 0;
        this.patrolIdx = (this.patrolIdx + 1) % entry.patrol.length;
        this.goTo(map, entry.patrol[this.patrolIdx]!);
      }
    }
    this.body.update(dtMs, map, NO_STICK);
  }
}
