import { Sprite, type Texture } from 'pixi.js';
import { TILE_SIZE, type TileCoord, type WorldMap } from '../world/WorldMap';
import { moveWithCollision } from './movement';

const SPEED = 80;

export class Player {
  readonly sprite: Sprite;
  private path: TileCoord[] = [];
  private walkT = 0;
  private stuckT = 0;

  constructor(
    texture: Texture,
    public x: number,
    public y: number,
  ) {
    this.sprite = new Sprite(texture);
    this.sprite.anchor.set(0.5, 1);
    this.sync();
  }

  tile(): TileCoord {
    return { tx: Math.floor(this.x / TILE_SIZE), ty: Math.floor((this.y - 1) / TILE_SIZE) };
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
      vx = stick.x * k * SPEED;
      vy = stick.y * k * SPEED;
    } else if (this.path.length > 0) {
      const w = this.path[0]!;
      const dx = w.tx * TILE_SIZE + TILE_SIZE / 2 - this.x;
      const dy = w.ty * TILE_SIZE + TILE_SIZE / 2 - this.y;
      const d = Math.hypot(dx, dy);
      if (d < Math.max(2, SPEED * dt)) {
        this.path.shift();
      } else {
        vx = (dx / d) * SPEED;
        vy = (dy / d) * SPEED;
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
    } else {
      this.stuckT = 0;
    }

    if (vx < -1) this.sprite.scale.x = -1;
    else if (vx > 1) this.sprite.scale.x = 1;
    this.walkT = wanted > 0 ? this.walkT + dt : 0;
    this.sync();
  }

  private sync(): void {
    const bob = this.walkT > 0 ? Math.abs(Math.sin(this.walkT * 12)) * 2 : 0;
    this.sprite.position.set(Math.round(this.x), Math.round(this.y - bob));
    this.sprite.zIndex = this.y;
  }
}
