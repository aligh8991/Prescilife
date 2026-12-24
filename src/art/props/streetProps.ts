import { PALETTE } from '../../core/config';
import { mix } from '../palette/color';
import { DEEP, RAMPS, makeRamp } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { createRng } from '../primitives/rng';
import { bayer, shadeFill } from '../primitives/shade';
import { contactShadow } from '../primitives/ground';
import { topDisc, topPlane } from '../primitives/lighting';

export function drawFountain(seed: number): PixelBuffer {
  const b = new PixelBuffer(64, 88);
  const c = createRng(seed).pick([PALETTE.magenta, PALETTE.cyan] as const);
  contactShadow(b, 32, 83, 30, 4);
  b.ellipse(32, 72, 30, 12, shadeFill(RAMPS.metal));
  b.ellipse(32, 70, 26, 9, (x, y) => (bayer(x, y) > 0.5 ? mix(DEEP, RAMPS.cyan[2]!, 0.7) : mix(DEEP, RAMPS.cyan[1]!, 0.8)));
  for (const [ry, rx] of [[54, 14], [42, 11], [30, 8]] as const) {
    b.ellipse(32, ry, rx, 3, c);
    b.ellipse(32, ry, rx - 2, 2, mix(DEEP, c, 0.3));
  }
  b.rect(30, 20, 4, 52, shadeFill(RAMPS.metal));
  b.ellipse(32, 16, 7, 7, shadeFill(makeRamp(c)));
  b.ellipse(32, 14, 3, 2, mix(c, 0xffffff, 0.7));
  b.outline(DEEP);
  return b;
}

export function drawCar(seed: number): PixelBuffer {
  const b = new PixelBuffer(96, 48);
  const r = createRng(seed);
  const body = r.pick([0xff2bd6, 0x19f0ff, 0xffe45e, 0x9b5cff, 0xe8e0c8, 0xff6a3d] as const);
  const glow = r.pick([PALETTE.magenta, PALETTE.cyan] as const);
  const glass = mix(0x0b1226, r.pick([PALETTE.cyan, PALETTE.magenta] as const), 0.35);
  const ramp = makeRamp(body);

  // Ground shadow with the underglow bleeding through it.
  b.ellipse(48, 44, 34, 3, mix(DEEP, glow, 0.16));

  // Sleek wedge silhouette: a raked nose, a low cabin and a kicked-up rear deck.
  const topAt = (x: number): number => {
    if (x < 14) return 32 - (x - 6) * 0.7;
    if (x < 30) return 26.4 - (x - 14) * 0.03;
    if (x < 66) return 26;
    if (x < 80) return 26 + (x - 66) * 0.3;
    return 30.2 + (x - 80) * 0.85;
  };
  for (let x = 6; x <= 92; x++) {
    const top = Math.round(topAt(x));
    for (let y = top; y <= 39; y++) {
      const d = y - top;
      const col = d === 0 ? mix(body, 0xffffff, 0.55)
        : d <= 2 ? ramp[4]!
        : d <= 6 ? ramp[3]!
        : d <= 10 ? ramp[2]!
        : ramp[1]!;
      b.set(x, y, col);
    }
  }

  // Bubble canopy with raked pillars and a glare streak.
  b.ellipse(48, 23, 19, 7, (x, y, _nx, ny) =>
    mix(mix(glass, 0x06040f, 0.35), glass, 0.35 + 0.5 * (1 - (ny + 1) / 2) + (bayer(x, y) - 0.5) * 0.12),
  );
  b.line(30, 29, 35, 18, mix(body, DEEP, 0.55));
  b.line(66, 29, 61, 18, mix(body, DEEP, 0.55));
  b.line(38, 28, 50, 17, mix(glass, 0xffffff, 0.38));

  // Panel seams and side vents.
  b.line(48, 29, 48, 37, mix(body, DEEP, 0.45));
  for (let i = 0; i < 3; i++) b.rect(54 + i * 3, 30, 2, 5, mix(body, DEEP, 0.6));
  b.rect(12, 31, 10, 2, mix(body, DEEP, 0.5));

  // Ducktail lip blended onto the rear deck.
  for (let x = 6; x <= 21; x++) {
    const t = Math.round(topAt(x)) - 1;
    b.rect(x, t, 1, 2, x > 19 ? mix(body, 0xffffff, 0.45) : mix(body, 0xffffff, 0.15));
  }

  // Wheels: dark tyres, glowing rims, bright hubs.
  for (const cx of [24, 74]) {
    b.ellipse(cx, 36, 9, 7, (_x, _y, _nx, ny) => (ny < -0.55 ? 0x1d1834 : 0x0d0a19));
    b.ellipse(cx, 36, 5, 4, (_x, _y, nx, ny) =>
      Math.hypot(nx, ny) > 0.62 ? mix(glow, 0xffffff, 0.3) : mix(DEEP, glow, 0.5),
    );
    b.ellipse(cx, 36, 2, 1, mix(glow, 0xffffff, 0.8));
  }
  b.rect(14, 41, 20, 1, mix(DEEP, glow, 0.3));
  b.rect(64, 41, 20, 1, mix(DEEP, glow, 0.3));

  // Light bars hugging the bodywork: cold white up front, hot red at the back.
  for (let x = 84; x <= 88; x++) {
    const t = Math.round(topAt(x)) + 1;
    b.rect(x, t, 1, 2, mix(PALETTE.cyan, 0xffffff, 0.55 - (x - 84) * 0.05));
  }
  b.rect(6, 32, 2, 6, 0xd81a3c);
  b.rect(7, 33, 1, 4, mix(0xff2b4a, 0xffffff, 0.45));

  // Front splitter and roof sensor pod.
  b.rect(82, 39, 11, 2, DEEP);
  b.rect(57, 15, 2, 4, RAMPS.metal[3]!);
  b.set(57, 14, 0xff3a3a);

  // Neon sill strip running the length of the car.
  b.rect(12, 39, 72, 1, mix(DEEP, glow, 0.75));
  b.rect(12, 38, 72, 1, mix(glow, 0xffffff, 0.35));

  b.outline(DEEP);
  return b;
}

export function drawTrash(_seed: number): PixelBuffer {
  const b = new PixelBuffer(32, 32);
  contactShadow(b, 16, 28, 9, 3);
  b.rect(10, 12, 12, 16, shadeFill(RAMPS.metal));
  topDisc(b, 16, 13, 7, 4, RAMPS.metal);
  b.rect(11, 19, 10, 1, RAMPS.dark);
  b.ellipse(7, 27, 5, 4, shadeFill(makeRamp(0x2a3a2a)));
  b.ellipse(25, 27, 4, 3, shadeFill(makeRamp(0x3a2a3a)));
  b.outline(DEEP);
  return b;
}

export function drawCrates(seed: number): PixelBuffer {
  const b = new PixelBuffer(32, 40);
  const woodRamp = makeRamp(0x7a5a46);
  const wood = shadeFill(woodRamp);
  contactShadow(b, 16, 38, 14, 3);
  b.rect(3, 20, 26, 18, wood);
  b.rect(3, 29, 26, 1, RAMPS.dark);
  topPlane(b, 3, 20, 26, 3, woodRamp);
  b.rect(8, 4 + (seed % 3), 18, 16, wood);
  topPlane(b, 8, 4 + (seed % 3), 18, 4, woodRamp);
  b.rect(8, 11 + (seed % 3), 18, 1, RAMPS.dark);
  b.rect(14, 24, 4, 2, PALETTE.cyan);
  b.outline(DEEP);
  return b;
}

/** Plaza chair: a chunky neo-plastic seat with a slatted back and a neon rim. */
export function drawChair(seed: number): PixelBuffer {
  const b = new PixelBuffer(32, 36);
  const r = createRng(seed);
  const color = r.pick([0xff2bd6, 0x19f0ff, 0x9b5cff, 0x37e6a4, 0xff6a3d] as const);
  const glow = mix(color, 0xffffff, 0.45);

  contactShadow(b, 16, 34, 11, 3);
  b.ellipse(16, 34, 10, 2, mix(DEEP, color, 0.14));

  // Backrest with two slats cut out of it.
  b.rect(6, 2, 20, 14, color);
  b.rect(6, 2, 20, 2, mix(color, 0xffffff, 0.5));
  b.rect(6, 14, 20, 2, mix(color, DEEP, 0.45));
  b.rect(10, 5, 3, 8, mix(DEEP, color, 0.5));
  b.rect(19, 5, 3, 8, mix(DEEP, color, 0.5));

  // Posts joining the back to the seat.
  b.rect(6, 15, 3, 4, RAMPS.metal[3]!);
  b.rect(23, 15, 3, 4, RAMPS.metal[3]!);

  // Seat cushion with a lit edge.
  b.rect(4, 18, 24, 6, mix(color, DEEP, 0.3));
  b.rect(4, 18, 24, 1, mix(color, 0xffffff, 0.4));
  b.rect(4, 22, 24, 2, mix(color, DEEP, 0.55));
  b.rect(5, 24, 22, 1, glow);

  // Legs and footrest.
  b.rect(5, 25, 3, 9, RAMPS.metal[2]!);
  b.rect(24, 25, 3, 9, RAMPS.metal[2]!);
  b.rect(9, 26, 2, 8, RAMPS.metal[1]!);
  b.rect(21, 26, 2, 8, RAMPS.metal[1]!);
  b.rect(6, 29, 20, 2, RAMPS.metal[2]!);

  b.outline(DEEP);
  return b;
}

/** Long concrete planter with a neon rim, used for greenery along the plaza edge. */
export function drawPlanter(seed: number): PixelBuffer {
  const b = new PixelBuffer(64, 44);
  const r = createRng(seed);
  const stone = makeRamp(0x4a4560);
  const glow = r.pick([PALETTE.magenta, PALETTE.cyan] as const);

  contactShadow(b, 32, 41, 28, 4);
  b.ellipse(32, 41, 27, 3, mix(DEEP, stone[1]!, 0.5));

  // Trough: front face, top lip, neon strip.
  b.rect(3, 24, 58, 15, (_x, _y, _nx, ny) => stone[ny < -0.2 ? 3 : ny > 0.6 ? 1 : 2]!);
  b.rect(2, 20, 60, 5, stone[4]!);
  b.rect(2, 20, 60, 1, mix(stone[4]!, 0xffffff, 0.35));
  b.rect(4, 25, 56, 1, mix(glow, 0xffffff, 0.45));
  b.rect(4, 26, 56, 1, mix(DEEP, glow, 0.6));
  for (let x = 8; x < 58; x += 12) b.rect(x, 30, 6, 6, mix(stone[1]!, DEEP, 0.35));

  // Soil with foliage spilling over the lip.
  b.rect(6, 18, 52, 4, 0x241a1a);
  const leaf = [0x37e6a4, 0x2a9a72, 0x9be36a] as const;
  for (let i = 0; i < 16; i++) {
    const x = 7 + r.int(50);
    const h = 4 + r.int(9);
    const c = leaf[r.int(3)]!;
    for (let y = 0; y < h; y++) b.set(x + Math.round(Math.sin(y / 2) * 1.2), 18 - y, mix(c, DEEP, 0.15 + (y / h) * 0.35));
    if (r.next() < 0.5) {
      b.set(x - 1, 18 - Math.floor(h / 2), c);
      b.set(x + 2, 18 - Math.floor(h / 2) + 1, c);
    }
  }

  b.outline(DEEP);
  return b;
}
