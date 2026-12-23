import { PALETTE } from '../../core/config';
import { mix } from './color';

export const DEEP = 0x07041a;

export function makeRamp(base: number, steps = 5): number[] {
  const out: number[] = [];
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    out.push(t <= 0.5 ? mix(DEEP, base, t * 2 * 0.95) : mix(base, 0xffffff, (t - 0.5) * 2 * 0.55));
  }
  return out;
}

export const RAMPS = {
  asphalt: makeRamp(0x2b2848),
  slab: makeRamp(0x3a3560),
  metal: makeRamp(0x5b6590),
  magenta: makeRamp(PALETTE.magenta),
  cyan: makeRamp(PALETTE.cyan),
  dark: DEEP,
};

export const NEON: number[] = [PALETTE.magenta, PALETTE.cyan, 0xffe45e, 0x9b5cff];
export const SKIN_TONES: number[] = [0xf1c9a5, 0xd9a47c, 0xb67a56, 0x8a553a, 0x5e3a28];
export const HAIR_COLORS: number[] = [0x1b1030, 0x4a2a1a, 0xe8e0c8, PALETTE.magenta, PALETTE.cyan];
export const CLOTH_COLORS: number[] = [0x2a2f5a, 0x5a1f4f, 0x1f4a55, 0x3a3a3f, 0x6a2a2a];
