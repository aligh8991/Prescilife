import { PALETTE } from '../../core/config';
import { mix } from '../palette/color';
import { CLOTH_COLORS, HAIR_COLORS, RAMPS, SKIN_TONES, makeRamp } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { createRng } from '../primitives/rng';
import { shadeFill } from '../primitives/shade';

export interface CharacterOpts {
  skin: number;
  hair: number;
  jacket: number;
  pants: number;
  accent: number;
  cyberEye: boolean;
  hairStyle: 0 | 1 | 2;
}

export function randomCharacter(seed: number): CharacterOpts {
  const r = createRng(seed);
  return {
    skin: r.pick(SKIN_TONES),
    hair: r.pick(HAIR_COLORS),
    jacket: r.pick(CLOTH_COLORS),
    pants: r.pick(CLOTH_COLORS),
    accent: r.pick([PALETTE.magenta, PALETTE.cyan] as const),
    cyberEye: r.next() < 0.5,
    hairStyle: r.pick([0, 1, 2] as const),
  };
}

export function drawCharacter(o: CharacterOpts): PixelBuffer {
  const b = new PixelBuffer(32, 48);
  const skinR = makeRamp(o.skin);
  const sk = shadeFill(skinR);
  const hr = shadeFill(makeRamp(o.hair));
  const jk = shadeFill(makeRamp(o.jacket));
  const pn = shadeFill(makeRamp(o.pants));
  const bt = shadeFill(RAMPS.metal);
  const eye = 0x0b0820;

  b.rect(11, 31, 5, 13, pn);
  b.rect(17, 31, 5, 13, pn);
  b.rect(10, 43, 6, 4, bt);
  b.rect(17, 43, 6, 4, bt);
  b.rect(9, 18, 14, 15, jk);
  b.rect(9, 18, 14, 1, o.accent);
  for (let y = 19; y < 33; y++) b.set(15, y, o.accent);
  b.rect(5, 19, 4, 13, jk);
  b.rect(23, 19, 4, 13, jk);
  b.ellipse(7, 33, 2, 2, sk);
  b.ellipse(25, 33, 2, 2, sk);
  b.rect(14, 16, 4, 3, skinR[1]!);
  b.ellipse(16, 10, 6, 7, sk);

  if (o.hairStyle === 2) {
    b.rect(15, 0, 3, 9, shadeFill(makeRamp(o.accent)));
  } else {
    b.ellipse(16, 6, 7, 5, hr);
    if (o.hairStyle === 1) {
      b.rect(9, 8, 3, 10, hr);
      b.rect(21, 8, 3, 10, hr);
    }
  }

  b.rect(12, 12, 2, 2, eye);
  b.rect(19, 12, 2, 2, o.cyberEye ? o.accent : eye);
  if (o.cyberEye) b.set(21, 12, mix(skinR[2]!, o.accent, 0.5));
  b.rect(15, 15, 3, 1, skinR[1]!);
  b.outline(RAMPS.dark);
  return b;
}
