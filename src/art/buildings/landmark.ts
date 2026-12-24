import { PALETTE } from '../../core/config';
import { mix } from '../palette/color';
import { DEEP, RAMPS } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { createRng } from '../primitives/rng';
import { bayer } from '../primitives/shade';

/**
 * The city landmark: a lattice broadcast spire with holographic rings that rises out of
 * the tallest tower by the plaza. It is drawn as one tall sprite so it clears every
 * roofline and can be read from anywhere on the map.
 */
export function drawLandmarkSpire(seed: number): PixelBuffer {
  const W = 96;
  const H = 264;
  const b = new PixelBuffer(W, H);
  const r = createRng(seed);
  const metal = RAMPS.metal;
  const accent = PALETTE.cyan;
  const hot = PALETTE.magenta;

  // Tapering tower: a solid shell with a lit lattice over it, so it has real mass.
  const base = H - 24;
  const top = 26;
  for (let y = top; y <= base; y++) {
    const t = (y - top) / (base - top);
    const half = Math.round(3 + 31 * t * t);
    const x0 = Math.round(W / 2 - half);
    const x1 = Math.round(W / 2 + half);
    b.rect(x0, y, x1 - x0 + 1, 1, (_px, _py, nx) => {
      const lit = 0.5 - nx * 0.45;
      return mix(mix(DEEP, metal[1]!, 0.75), metal[3]!, Math.max(0, lit) * 0.6);
    });
    b.set(x0, y, metal[3]!);
    b.set(x1, y, metal[1]!);
    // Lattice seams across the shell.
    if (y % 9 === 0) b.rect(x0 + 1, y, x1 - x0 - 1, 1, mix(metal[2]!, DEEP, 0.45));
    for (let px = x0 + 4; px < x1 - 3; px += 7) b.set(px, y, mix(metal[2]!, DEEP, 0.35));
    if (y % 18 === 9) b.line(x0 + 2, y, x1 - 2, y - 8, mix(metal[3]!, DEEP, 0.55));
  }

  // Lit seams running up the tower.
  for (const dx of [-9, 6]) {
    for (let y = top + 30; y < base; y += 2) {
      const t = (y - top) / (base - top);
      const half = Math.round(3 + 31 * t * t);
      if (Math.abs(dx) > half - 3) continue;
      b.set(W / 2 + dx, y, mix(accent, DEEP, 0.35));
    }
  }

  // Holographic rings strung up the tower, drawn as full ellipses.
  for (const [cy, rx] of [[76, 30], [134, 24], [190, 17]] as const) {
    const ry = Math.max(3, Math.round(rx * 0.26));
    for (let i = 0; i < 220; i++) {
      const a = (i / 220) * Math.PI * 2;
      const px = Math.round(W / 2 + Math.cos(a) * rx);
      const py = Math.round(cy + Math.sin(a) * ry);
      if (bayer(px, py) < 0.25) continue;
      const c = b.get(px, py);
      b.set(px, py, c === null ? mix(DEEP, accent, 0.6) : mix(c, accent, 0.55));
    }
    // Soft glow under the ring so it reads as light, not paint.
    for (let dy = 1; dy <= 3; dy++) {
      for (let px = -rx; px <= rx; px++) {
        const px2 = Math.round(W / 2 + px);
        const py = Math.round(cy + Math.sin(Math.acos(Math.max(-1, Math.min(1, px / rx)))) * ry) + dy;
        if (bayer(px2, py) < 0.55 - dy * 0.14) b.set(px2, py, mix(b.get(px2, py) ?? DEEP, accent, 0.22));
      }
    }
    // Platform plate at each ring.
    b.rect(W / 2 - rx + 4, cy + ry + 2, (rx - 4) * 2, 3, metal[2]!);
    b.rect(W / 2 - rx + 4, cy + ry + 2, (rx - 4) * 2, 1, metal[3]!);
  }

  // Antenna tip with a warning beacon.
  b.rect(W / 2 - 1, 6, 2, 16, metal[3]!);
  b.rect(W / 2 - 3, 3, 6, 4, hot);
  b.rect(W / 2 - 2, 2, 4, 2, mix(hot, 0xffffff, 0.7));
  for (let y = -6; y < 12; y++) {
    for (let x = -9; x <= 9; x++) {
      const d = Math.hypot(x / 9, (y + 3) / 9);
      if (d > 1 || b.get(Math.round(W / 2 + x), y + 5) !== null) continue;
      if (bayer(x + 40, y + 40) < (1 - d) * 0.5) b.set(Math.round(W / 2 + x), y + 5, mix(DEEP, hot, 0.35));
    }
  }

  // Base platform where the spire meets the roof.
  b.rect(W / 2 - 22, H - 26, 44, 10, metal[1]!);
  b.rect(W / 2 - 19, H - 28, 38, 4, metal[2]!);
  b.rect(W / 2 - 22, H - 18, 44, 2, DEEP);
  for (let i = 0; i < 4; i++) b.rect(W / 2 - 16 + i * 9, H - 24, 4, 6, mix(accent, DEEP, 0.4));
  // Support legs carry the platform down to the roof, so nothing floats.
  for (const sx of [-20, 16]) {
    b.rect(W / 2 + sx, H - 22, 4, 15, metal[2]!);
    b.rect(W / 2 + sx, H - 22, 1, 15, mix(metal[2]!, 0xffffff, 0.25));
    b.rect(W / 2 + sx - 1, H - 8, 6, 3, mix(metal[1]!, DEEP, 0.4));
  }

  // A couple of service pods climbing the mast for scale.
  for (const [py, ax] of [[96, -12], [152, 10], [210, -8]] as const) {
    b.rect(W / 2 + ax, py, 12, 8, metal[2]!);
    b.rect(W / 2 + ax + 1, py + 1, 10, 3, metal[3]!);
    b.rect(W / 2 + ax + 2, py + 5, 3, 2, mix(accent, 0xffffff, 0.4));
    if (r.next() < 0.7) b.rect(W / 2 + ax + 6, py + 5, 3, 2, mix(hot, 0xffffff, 0.3));
  }

  b.outline(DEEP);
  return b;
}
