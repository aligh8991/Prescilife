import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import type { BuildingKind } from '../art/buildings/building';
import { mix } from '../art/palette/color';
import { createRng } from '../art/primitives/rng';
import { PALETTE } from '../core/config';
import type { Quality } from '../save/settings';
import { TILE_SIZE, type PropPlacement } from '../world/WorldMap';

type Mode = 'steady' | 'pulse' | 'flicker';

interface Light {
  sprite: Sprite;
  x: number;
  y: number;
  r: number;
  base: number;
  mode: Mode;
  phase: number;
  tier: 1 | 2 | 3;
}

interface Puff {
  sprite: Sprite;
  x: number;
  y: number;
  age: number;
  life: number;
  sway: number;
}

interface Emitter {
  x: number;
  y: number;
  wait: number;
}

export interface LitBuilding {
  kind: BuildingKind;
  tx: number;
  ty: number;
  w: number;
  h: number;
  doorTx?: number;
}

export interface ViewRect {
  l: number;
  t: number;
  r: number;
  b: number;
}

// Accent, second accent and window glow per building kind (mirrors the building art styles).
const TINT: Record<BuildingKind, [number, number, number]> = {
  noodle: [0xff6a3d, PALETTE.magenta, 0xffb36a],
  clinic: [0x3dff9a, PALETTE.cyan, 0xb8ffe8],
  arcade: [PALETTE.magenta, PALETTE.cyan, 0xff7ae8],
  pawn: [0xffe45e, 0xff6a3d, 0xffd88a],
  store: [PALETTE.cyan, PALETTE.magenta, 0xcff8ff],
  hotel: [PALETTE.magenta, PALETTE.cyan, 0xffa0f0],
  apartment: [PALETTE.cyan, 0xffe45e, 0xffe9a0],
  tower: [PALETTE.magenta, PALETTE.cyan, 0xa0e8ff],
  corp: [PALETTE.cyan, PALETTE.magenta, 0xffe9a0],
  gate: [PALETTE.magenta, PALETTE.cyan, 0xff5a5a],
};

// Hour of day -> screen tint (multiplied over the world) and how night-like it is.
const AMBIENT: Array<[number, number]> = [
  [0, 0x5a62b0],
  [5, 0x5a62b0],
  [6.5, 0xd8a0b8],
  [8, 0xffffff],
  [17, 0xffffff],
  [18.5, 0xffb890],
  [20.5, 0x5a62b0],
  [24, 0x5a62b0],
];
const NIGHT: Array<[number, number]> = [
  [0, 1],
  [5, 1],
  [6.5, 0.6],
  [8, 0],
  [17, 0],
  [18.5, 0.5],
  [20.5, 1],
  [24, 1],
];

const TIER_MAX: Record<Quality, number> = { low: 1, medium: 2, high: 3 };

function sample(keys: Array<[number, number]>, hour: number, color: boolean): number {
  for (let i = 0; i + 1 < keys.length; i++) {
    const [h0, v0] = keys[i]!;
    const [h1, v1] = keys[i + 1]!;
    if (hour >= h0 && hour <= h1) {
      const t = (hour - h0) / (h1 - h0);
      return color ? mix(v0, v1, t) : v0 + (v1 - v0) * t;
    }
  }
  return keys[keys.length - 1]![1];
}

export function makeGlowCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return c;
}

export function makePuffCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(235,240,255,0.9)');
  grad.addColorStop(1, 'rgba(235,240,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return c;
}

export class Lighting {
  readonly overlay = new Graphics();
  readonly glow = new Container();
  private readonly lights: Light[] = [];
  private readonly puffs: Puff[] = [];
  private readonly emitters: Emitter[] = [];
  private readonly rng = createRng(77);
  private time = 0;

  constructor(
    private readonly glowTex: Texture,
    private readonly puffTex: Texture,
    buildings: LitBuilding[],
    props: PropPlacement[],
    private quality: Quality,
  ) {
    this.overlay.blendMode = 'multiply';
    this.overlay.eventMode = 'none';
    this.glow.eventMode = 'none';
    this.collectProps(props);
    for (const b of buildings) this.collectBuilding(b);
  }

  setQuality(q: Quality): void {
    this.quality = q;
  }

  layout(w: number, h: number): void {
    this.overlay.clear().rect(0, 0, w, h).fill(0xffffff);
  }

  sync(world: Container): void {
    this.glow.position.copyFrom(world.position);
    this.glow.scale.copyFrom(world.scale);
  }

  update(dtMs: number, hour: number, view: ViewRect): void {
    const dt = dtMs / 1000;
    this.time += dt;
    const night = sample(NIGHT, hour, false);
    this.overlay.visible = night > 0.01;
    this.overlay.tint = sample(AMBIENT, hour, true);
    const scale = 0.1 + 0.9 * night;
    const maxTier = TIER_MAX[this.quality];
    const t = this.time;
    for (const l of this.lights) {
      const on =
        l.tier <= maxTier &&
        scale > 0.12 &&
        l.x + l.r > view.l &&
        l.x - l.r < view.r &&
        l.y + l.r > view.t &&
        l.y - l.r < view.b;
      l.sprite.visible = on;
      if (!on) continue;
      let m = 1;
      if (l.mode === 'pulse') {
        m = 0.82 + 0.18 * Math.sin(t * 2 + l.phase);
      } else if (l.mode === 'flicker') {
        m = 0.78 + 0.22 * Math.sin(t * 9 + l.phase) * Math.sin(t * 3.7 + l.phase * 2);
        if (Math.sin(t * 1.3 + l.phase * 5) > 0.94) m *= 0.35;
      }
      l.sprite.alpha = Math.min(1, l.base * scale * m);
    }
    this.updateSteam(dt, view);
  }

  destroy(): void {
    this.overlay.destroy();
    this.glow.destroy({ children: true });
  }

  private updateSteam(dt: number, view: ViewRect): void {
    const on = this.quality === 'high';
    if (on) {
      for (const e of this.emitters) {
        e.wait -= dt;
        const near = e.x > view.l - 40 && e.x < view.r + 40 && e.y > view.t - 40 && e.y < view.b + 40;
        if (e.wait <= 0 && near && this.puffs.length < 36) {
          e.wait = 0.55 + this.rng.next() * 0.5;
          const sprite = new Sprite(this.puffTex);
          sprite.anchor.set(0.5);
          sprite.eventMode = 'none';
          this.glow.addChild(sprite);
          this.puffs.push({ sprite, x: e.x, y: e.y, age: 0, life: 2 + this.rng.next(), sway: this.rng.next() * 6.28 });
        }
      }
    }
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i]!;
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1 || !on) {
        p.sprite.destroy();
        this.puffs.splice(i, 1);
        continue;
      }
      p.sprite.position.set(p.x + Math.sin(p.age * 2 + p.sway) * 3, p.y - k * 22);
      p.sprite.alpha = 0.32 * (1 - k);
      p.sprite.scale.set(0.5 + k * 0.9);
    }
  }

  private add(
    x: number,
    y: number,
    r: number,
    color: number,
    base: number,
    mode: Mode,
    tier: 1 | 2 | 3,
    squash = 1,
  ): void {
    const sprite = new Sprite(this.glowTex);
    sprite.anchor.set(0.5);
    sprite.blendMode = 'add';
    sprite.tint = color;
    sprite.width = r * 2;
    sprite.height = r * 2 * squash;
    sprite.position.set(x, y);
    sprite.visible = false;
    sprite.eventMode = 'none';
    this.glow.addChild(sprite);
    this.lights.push({ sprite, x, y, r, base, mode, phase: this.rng.next() * 6.28, tier });
  }

  private collectProps(props: PropPlacement[]): void {
    for (const p of props) {
      const px = p.tx * TILE_SIZE;
      const py = (p.ty + 1) * TILE_SIZE;
      if (p.kind === 'lamp') {
        const c = createRng(p.tx * 31 + p.ty).pick([PALETTE.magenta, PALETTE.cyan] as const);
        this.add(px + 16, py - 54, 54, c, 0.9, 'steady', 1);
        this.add(px + 16, py - 6, 46, c, 0.4, 'steady', 1, 0.5);
      } else if (p.kind === 'vending') {
        this.add(px + 16, py - 36, 34, PALETTE.cyan, 0.5, 'pulse', 2);
      } else if (p.kind === 'fountain') {
        this.add(px + 32, py + TILE_SIZE - 24, 54, PALETTE.cyan, 0.5, 'pulse', 2);
      } else if (p.kind === 'stand') {
        this.add(px + 32, py - 34, 48, 0xffb36a, 0.65, 'pulse', 2);
        this.emitters.push({ x: px + 32, y: py - 34, wait: this.rng.next() });
      } else if (p.kind === 'car') {
        const c = this.rng.next() < 0.5 ? PALETTE.magenta : PALETTE.cyan;
        this.add(px + 48, py - 6, 42, c, 0.45, 'steady', 3, 0.4);
      }
    }
  }

  private collectBuilding(b: LitBuilding): void {
    const [a1, a2, win] = TINT[b.kind];
    const W = b.w * TILE_SIZE;
    const H = b.h * TILE_SIZE;
    const ox = b.tx * TILE_SIZE;
    const oy = b.ty * TILE_SIZE;
    const gy = H - 64;

    if (b.kind === 'gate') {
      this.add(ox + W / 2, oy + 34, 54, 0xff3a3a, 0.8, 'pulse', 1);
      return;
    }

    const busy = b.kind === 'arcade' || b.kind === 'noodle' || b.kind === 'pawn';
    this.add(ox + W / 2, oy + gy - 5, Math.min(W, 104) * 0.62, a1, 0.75, busy ? 'flicker' : 'pulse', 1);

    if (b.kind === 'corp') {
      this.add(ox + W / 2, oy + gy + 36, W * 0.55, win, 0.55, 'steady', 1);
      this.add(ox + W / 2, oy + 14, 46, a1, 0.8, 'pulse', 1);
    } else {
      this.add(ox + W / 2, oy + gy + 14, W * 0.5, a1, 0.35, 'steady', 2);
      const screens = b.kind === 'arcade';
      this.add(ox + W * 0.22, oy + gy + 36, 30, win, 0.55, screens ? 'flicker' : 'steady', 2);
      this.add(ox + W * 0.78, oy + gy + 36, 30, screens ? a2 : win, 0.55, screens ? 'flicker' : 'steady', 2);
    }

    if (b.kind === 'tower' || b.kind === 'arcade' || b.kind === 'hotel' || b.kind === 'noodle') {
      this.add(ox + W / 2, oy + 15, 44, a1, 0.7, 'pulse', 2);
    }
    if (W >= 160 && b.kind !== 'apartment') {
      this.add(ox + 8, oy + gy - 26, 30, a1, 0.6, 'flicker', 3);
      this.add(ox + W - 10, oy + gy - 26, 30, a2, 0.6, 'flicker', 3);
    }
    if (b.kind === 'tower' || b.kind === 'corp') {
      const mid = oy + (H + 28) / 2 - 20;
      this.add(ox + 6, mid, 60, a1, 0.25, 'steady', 3);
      this.add(ox + W - 14, mid, 60, a2, 0.25, 'steady', 3);
    }
    if (b.doorTx !== undefined) {
      this.add(ox + b.doorTx * TILE_SIZE + 32, oy + gy + 36, 40, win, 0.8, 'steady', 1);
    }
    if (b.kind === 'noodle') {
      this.emitters.push({ x: ox + W * 0.72, y: oy + gy + 8, wait: this.rng.next() * 1.5 });
    }
  }
}
