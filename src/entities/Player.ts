import { Sprite } from 'pixi.js';
import type { Dir } from '../art/characters/character';
import type { CharacterTextures } from '../art/characters/frames';
import { TILE_SIZE, type TileCoord, type WorldMap } from '../world/WorldMap';
import { moveWithCollision } from './movement';

export class Player {
  readonly sprite: Sprite;
  speed = 100;
  private path: TileCoord[] = [];
  private walkT = 0;
  private stuckT = 0;
  private dir: Dir = 'down';

  constructor(
    private textures: CharacterTextures,
    public x: number,
    public y: number,
  ) {
    this.sprite = new Sprite(textures('down', 0));
    this.sprite.anchor.set(0.5, 1);
    this.sync(0);
  }

  tile(): TileCoord {
    return { tx: Math.floor(this.x / TILE_SIZE), ty: Math.floor((this.y - 1) / TILE_SIZE) };
  }

  place(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.path = [];
    this.sync(0);
  }

  setPath(path: TileCoord[]): void {
    this.path = path.slice();
  }

  pathEnd(): TileCoord | null {
    return this.path.length > 0 ? this.path[this.path.length - 1]! : null;
  }

  update(dtMs: number, map: WorldMap, stick: { x: number; y: number }): void {
    const dt = Math.min(dtMs, 50) / 1000;
    let vx = 0;
    let vy = 0;
    const mag = Math.hypot(stick.x, stick.y);

    if (mag > 0.15) {
      this.path = [];
      const k = Math.min(1, mag) / mag;
      vx = stick.x * k * this.speed;
      vy = stick.y * k * this.speed;
    } else if (this.path.length > 0) {
      const w = this.path[0]!;
      const dx = w.tx * TILE_SIZE + TILE_SIZE / 2 - this.x;
      const dy = w.ty * TILE_SIZE + TILE_SIZE / 2 - this.y;
      const d = Math.hypot(dx, dy);
      if (d < Math.max(2, this.speed * dt)) {
        this.path.shift();
      } else {
        vx = (dx / d) * this.speed;
        vy = (dy / d) * this.speed;
      }
    }

    const bx = this.x;
    const by = this.y;
    moveWithCollision(map, this, vx * dt, vy * dt);
    const moved = Math.hypot(this.x - bx, this.y - by);
    const wanted = Math.hypot(vx, vy) * dt;

    if (wanted > 0) {
      this.stuckT = moved < wanted * 0.2 ? this.stuckT + dt : 0;
      if (this.stuckT > 0.4) {
        this.path = [];
        this.stuckT = 0;
      }
      this.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : vy > 0 ? 'down' : 'up';
      this.walkT += dt;
    } else {
      this.stuckT = 0;
      this.walkT = 0;
    }

    const frame = wanted > 0 ? 1 + (Math.floor(this.walkT * 10) % 4) : 0;
    this.sync(frame);
  }

  private sync(frame: number): void {
    this.sprite.texture = this.textures(this.dir, frame);
    this.sprite.position.set(Math.round(this.x), Math.round(this.y));
    this.sprite.zIndex = this.y;
  }
}
