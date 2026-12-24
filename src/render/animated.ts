import { Container, Sprite, type Texture } from 'pixi.js';
import { signAccents, zoneFor, type BuildingKind } from '../art/buildings/building';
import { planSigns } from '../art/buildings/signPlan';
import { PALETTE } from '../core/config';
import type { Quality } from '../save/settings';
import { TILE_SIZE, type PropPlacement } from '../world/WorldMap';

export interface AnimatedBuilding {
  kind: BuildingKind;
  tx: number;
  ty: number;
  w: number;
  h: number;
}

interface Bulb {
  sprite: Sprite;
  phase: number;
  tier: 1 | 2;
}

interface Beacon {
  sprite: Sprite;
  phase: number;
}

interface Sweep {
  sprite: Sprite;
  x: number;
  y: number;
  w: number;
  phase: number;
}

const TIER: Record<Quality, number> = { low: 1, medium: 2, high: 3 };

/** Tight bright dot used for marquee bulbs and rooftop beacons. */
export function makeBulbCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(8, 8, 0, 8, 8, 8);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.22)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 16, 16);
  return c;
}

/**
 * Animated neon on top of the baked building art. The signs themselves stay in the
 * texture atlas; this layer adds moving light: a chasing row of bulbs along every shop
 * fascia, blinking rooftop beacons, a sweep bar on high quality and fountain shimmer.
 */
export class StreetAnimation {
  readonly layer = new Container();
  private readonly bulbs: Bulb[] = [];
  private readonly beacons: Beacon[] = [];
  private readonly sweeps: Sweep[] = [];
  private readonly shimmer: Array<{ sprite: Sprite; phase: number; sx: number; sy: number }> = [];
  private time = 0;
  private quality: Quality;

  constructor(
    bulbTex: Texture,
    buildings: AnimatedBuilding[],
    props: PropPlacement[],
    quality: Quality,
  ) {
    this.quality = quality;
    this.layer.eventMode = 'none';

    for (const b of buildings) {
      if (b.kind === 'gate') continue;
      const [accent, accent2] = signAccents(b.kind, zoneFor(b.ty));
      const signs = planSigns({ kind: b.kind, w: b.w, h: b.h, seed: b.tx * 7 + b.ty * 13 }, accent, accent2);
      const ox = b.tx * TILE_SIZE;
      const oy = b.ty * TILE_SIZE;

      for (const sign of signs) {
        if (sign.role !== 'fascia') continue;
        // Bulbs run along the bottom rail of the fascia, like a lit marquee.
        const railY = oy + sign.y + sign.h - 2;
        for (let i = 0, x = ox + sign.x + 3; x <= ox + sign.x + sign.w - 4; x += 8, i++) {
          const sprite = new Sprite(bulbTex);
          sprite.anchor.set(0.5);
          sprite.blendMode = 'add';
          sprite.tint = sign.color;
          sprite.width = 6;
          sprite.height = 6;
          sprite.position.set(x, railY);
          sprite.eventMode = 'none';
          this.layer.addChild(sprite);
          this.bulbs.push({ sprite, phase: i * 0.55, tier: 1 });
        }
        const sweep = new Sprite(bulbTex);
        sweep.anchor.set(0.5);
        sweep.blendMode = 'add';
        sweep.tint = PALETTE.white;
        sweep.width = 4;
        sweep.height = sign.h + 4;
        sweep.eventMode = 'none';
        sweep.visible = false;
        this.layer.addChild(sweep);
        this.sweeps.push({ sprite: sweep, x: ox + sign.x, y: oy + sign.y + sign.h / 2, w: sign.w, phase: 0 });
      }

      // Aircraft-style warning beacon on the roof corner.
      const beacon = new Sprite(bulbTex);
      beacon.anchor.set(0.5);
      beacon.blendMode = 'add';
      beacon.tint = 0xff3a3a;
      beacon.width = 8;
      beacon.height = 8;
      beacon.position.set(ox + b.w * TILE_SIZE - 6, oy + 5);
      beacon.eventMode = 'none';
      this.layer.addChild(beacon);
      this.beacons.push({ sprite: beacon, phase: (b.tx * 3 + b.ty) % 7 });
      const second = accent2;
      const twin = new Sprite(bulbTex);
      twin.anchor.set(0.5);
      twin.blendMode = 'add';
      twin.tint = second;
      twin.width = 5;
      twin.height = 5;
      twin.position.set(ox + 6, oy + 9);
      twin.eventMode = 'none';
      this.layer.addChild(twin);
      this.bulbs.push({ sprite: twin, phase: 1.4, tier: 2 });
    }

    for (const p of props) {
      if (p.kind !== 'fountain') continue;
      const sprite = new Sprite(bulbTex);
      sprite.anchor.set(0.5);
      sprite.blendMode = 'add';
      sprite.tint = PALETTE.cyan;
      sprite.position.set(p.tx * TILE_SIZE + 32, (p.ty + 2) * TILE_SIZE - 30);
      sprite.eventMode = 'none';
      this.layer.addChild(sprite);
      this.shimmer.push({ sprite, phase: 0, sx: 56 / 16, sy: 40 / 16 });
    }
  }

  setQuality(q: Quality): void {
    this.quality = q;
  }

  update(dtMs: number): void {
    this.time += dtMs / 1000;
    const t = this.time;
    const tier = TIER[this.quality];

    for (const bulb of this.bulbs) {
      const on = bulb.tier <= tier;
      bulb.sprite.visible = on;
      if (!on) continue;
      // A wave running down the row: the classic chasing bulb effect.
      const wave = 0.5 + 0.5 * Math.sin(t * 3.2 - bulb.phase);
      bulb.sprite.alpha = 0.15 + 0.85 * wave * wave;
    }

    for (const b of this.beacons) {
      const on = tier >= 2;
      b.sprite.visible = on;
      if (!on) continue;
      // Sharp square-wave blink, the way a real roof beacon reads.
      b.sprite.alpha = Math.sin(t * 2.1 + b.phase) > 0.45 ? 0.95 : 0.05;
    }

    for (const s of this.sweeps) {
      const on = tier >= 3;
      s.sprite.visible = on;
      if (!on) continue;
      const travel = Math.max(4, s.w - 6);
      s.sprite.position.set(s.x + 3 + ((t * 30 + s.phase * 40) % travel), s.y);
      s.sprite.alpha = 0.5;
    }

    for (const s of this.shimmer) {
      const on = tier >= 2;
      s.sprite.visible = on;
      if (!on) continue;
      s.sprite.alpha = 0.25 + 0.2 * Math.sin(t * 1.6 + s.phase);
      s.sprite.scale.set(s.sx * (1 + 0.06 * Math.sin(t * 1.1)), s.sy * (1 + 0.09 * Math.sin(t * 1.4)));
    }
  }

  destroy(): void {
    this.layer.destroy({ children: true });
  }
}
