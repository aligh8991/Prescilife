import { PALETTE } from '../../core/config';
import { mix } from '../palette/color';
import { CLOTH_COLORS, DEEP, HAIR_COLORS, RAMPS, SKIN_TONES, makeRamp } from '../palette/ramps';
import { PixelBuffer } from '../primitives/PixelBuffer';
import { createRng } from '../primitives/rng';
import { bayer, shadeFill } from '../primitives/shade';

export type Dir = 'down' | 'up' | 'left' | 'right';
export const DIRS: readonly Dir[] = ['down', 'right', 'up', 'left'];
export const FRAME_COUNT = 5;
export const HAIR_STYLE_COUNT = 5;
export const JACKET_STYLE_COUNT = 3;

export interface CharacterOpts {
  skin: number;
  hair: number;
  jacket: number;
  pants: number;
  accent: number;
  cyberEye: boolean;
  cyberArm: boolean;
  hairStyle: number;
  jacketStyle: number;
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
    cyberArm: r.next() < 0.3,
    hairStyle: r.int(HAIR_STYLE_COUNT),
    jacketStyle: r.int(JACKET_STYLE_COUNT),
  };
}

type Shade = ReturnType<typeof shadeFill>;

interface Ctx {
  b: PixelBuffer;
  o: CharacterOpts;
  phase: number;
  by: number;
  skinR: number[];
  sk: Shade;
  hr: Shade;
  hrAccent: Shade;
  jk: Shade;
  sleeve: Shade;
  sleeveDark: Shade;
  pn: Shade;
  pnDark: Shade;
  bt: Shade;
  metal: Shade;
}

const EYE = 0x0b0820;
const SHADOW = 0x07041a;

function mirrorX(src: PixelBuffer): PixelBuffer {
  const out = new PixelBuffer(src.width, src.height);
  for (let y = 0; y < src.height; y++) {
    for (let x = 0; x < src.width; x++) {
      out.data[y * src.width + (src.width - 1 - x)] = src.data[y * src.width + x]!;
    }
  }
  return out;
}

function hairFront(c: Ctx, back: boolean): void {
  const { b, o, by } = c;
  const style = o.hairStyle;
  if (style === 2) {
    b.rect(15, by, 3, back ? 14 : 9, c.hrAccent);
    return;
  }
  if (back) b.ellipse(16, 10 + by, style === 3 ? 6.2 : 6.8, style === 3 ? 6 : 7.6, c.hr);
  else if (style === 3) b.ellipse(16, 5 + by, 6, 3.5, c.hr);
  else b.ellipse(16, 6 + by, 7, 5, c.hr);
  if (style === 1) {
    if (back) b.rect(9, 8 + by, 14, 12, c.hr);
    else {
      b.rect(9, 8 + by, 3, 10, c.hr);
      b.rect(21, 8 + by, 3, 10, c.hr);
    }
  }
  if (style === 4) for (const x of [10, 14, 18, 21]) b.rect(x, 1 + by, 2, 4, c.hr);
}

function drawFront(c: Ctx, back: boolean): void {
  const { b, o, phase, by, skinR } = c;
  const edge = mix(o.jacket, DEEP, 0.55);
  const brow = mix(o.hair, DEEP, 0.3);
  const liftL = phase > 0 ? 2 : 0;
  const liftR = phase < 0 ? 2 : 0;
  b.rect(11, 31 + by, 5, 13 - by - liftL, c.pn);
  b.rect(17, 31 + by, 5, 13 - by - liftR, c.pn);
  b.rect(10, 43 - liftL, 6, 4, c.bt);
  b.rect(17, 43 - liftR, 6, 4, c.bt);
  b.rect(10, 46 - liftL, 6, 1, RAMPS.dark);
  b.rect(17, 46 - liftR, 6, 1, RAMPS.dark);
  b.rect(9, 18 + by, 14, 15, c.jk);
  b.rect(9, 32 + by, 14, 1, edge);
  b.rect(22, 19 + by, 1, 13, edge);
  if (o.jacketStyle === 2) {
    b.rect(9, 33 + by, 6, 7, c.jk);
    b.rect(17, 33 + by, 6, 7, c.jk);
    b.rect(9, 39 + by, 6, 1, edge);
    b.rect(17, 39 + by, 6, 1, edge);
  }
  b.rect(12, 17 + by, 8, 2, mix(o.jacket, 0xffffff, 0.25));
  b.rect(9, 18 + by, 14, 1, o.accent);
  if (!back) {
    for (let y = 19; y < 33; y++) b.set(15, y + by, o.accent);
    b.rect(10, 28 + by, 3, 1, edge);
    b.rect(19, 28 + by, 3, 1, edge);
  }

  const swing = phase * 2;
  b.rect(5, 19 + by + swing, 4, 13, o.cyberArm ? c.metal : c.sleeve);
  b.rect(23, 19 + by - swing, 4, 13, c.sleeve);
  if (o.cyberArm) for (let y = 21; y < 31; y++) b.set(6, y + by + swing, o.accent);
  b.rect(5, 30 + by + swing, 4, 1, o.accent);
  b.rect(23, 30 + by - swing, 4, 1, o.accent);
  b.ellipse(7, 33 + by + swing, 2, 2, o.cyberArm ? c.metal : c.sk);
  b.ellipse(25, 33 + by - swing, 2, 2, c.sk);

  b.rect(14, 16 + by, 4, 3, skinR[1]!);
  b.ellipse(16, 10 + by, 6, 7, c.sk);
  hairFront(c, back);
  if (!back) {
    b.rect(12, 11 + by, 2, 1, brow);
    b.rect(19, 11 + by, 2, 1, brow);
    b.rect(12, 12 + by, 2, 2, EYE);
    b.rect(19, 12 + by, 2, 2, o.cyberEye ? o.accent : EYE);
    b.set(13, 12 + by, 0xe8e0ff);
    if (o.cyberEye) b.set(21, 12 + by, mix(skinR[2]!, o.accent, 0.5));
    b.rect(15, 15 + by, 3, 1, skinR[1]!);
    b.rect(15, 16 + by, 3, 1, mix(o.skin, 0xff4a8a, 0.45));
  }
}

function drawSide(c: Ctx): void {
  const { b, o, phase, by, skinR } = c;
  const edge = mix(o.jacket, DEEP, 0.55);
  const brow = mix(o.hair, DEEP, 0.3);
  const s = phase * 3;
  b.rect(14 - s, 31 + by, 5, 13 - by, c.pnDark);
  b.rect(14 - s, 43, 7, 4, c.bt);
  b.rect(14 + s, 19 + by, 4, 12, c.sleeveDark);
  b.rect(11, 18 + by, 10, 15, c.jk);
  b.rect(11, 32 + by, 10, 1, edge);
  if (o.jacketStyle === 2) b.rect(11, 33 + by, 10, 7, c.jk);
  b.rect(11, 18 + by, 10, 1, o.accent);
  b.rect(14 + s, 31 + by, 5, 13 - by, c.pn);
  b.rect(14 + s, 43, 7, 4, c.bt);
  b.rect(14 + s, 46, 7, 1, RAMPS.dark);
  b.rect(14 - s, 19 + by, 4, 13, o.cyberArm ? c.metal : c.sleeve);
  b.rect(14 - s, 30 + by, 4, 1, o.accent);
  if (o.cyberArm) for (let y = 21; y < 31; y++) b.set(15 - s, y + by, o.accent);
  b.ellipse(16 - s, 33 + by, 2, 2, o.cyberArm ? c.metal : c.sk);

  b.rect(14, 16 + by, 4, 3, skinR[1]!);
  b.ellipse(16, 10 + by, 6, 7, c.sk);
  const style = o.hairStyle;
  if (style === 2) b.rect(13, by, 3, 9, c.hrAccent);
  else if (style === 3) b.ellipse(15, 5 + by, 6, 3.5, c.hr);
  else b.ellipse(15, 6 + by, 7, 5, c.hr);
  if (style === 1) b.rect(8, 8 + by, 5, 11, c.hr);
  if (style === 4) for (const x of [9, 12, 15, 18]) b.rect(x, 1 + by, 2, 4, c.hr);
  b.rect(19, 11 + by, 3, 1, brow);
  b.rect(19, 12 + by, 2, 2, o.cyberEye ? o.accent : EYE);
  if (!o.cyberEye) b.set(20, 12 + by, 0xe8e0ff);
  b.set(22, 13 + by, skinR[2]!);
  b.set(20, 15 + by, skinR[1]!);
  b.set(21, 16 + by, mix(o.skin, 0xff4a8a, 0.45));
}

function footShadow(b: PixelBuffer): void {
  for (let y = 41; y < 48; y++) {
    for (let x = 3; x < 29; x++) {
      const d = Math.hypot((x + 0.5 - 16) / 12, (y + 0.5 - 45) / 3.2);
      if (d <= 1 && b.get(x, y) === null && bayer(x, y) < (1 - d) * 0.9 + 0.2) b.set(x, y, SHADOW);
    }
  }
}

export function drawCharacter(o: CharacterOpts, dir: Dir = 'down', frame = 0): PixelBuffer {
  if (dir === 'left') return mirrorX(drawCharacter(o, 'right', frame));
  const phase = frame === 0 ? 0 : ([1, 0, -1, 0][frame - 1] ?? 0);
  const by = frame === 1 || frame === 3 ? 1 : 0;
  const skinR = makeRamp(o.skin);
  const sk = shadeFill(skinR);
  const jk = shadeFill(makeRamp(o.jacket));
  const jkDark = shadeFill(makeRamp(mix(o.jacket, DEEP, 0.4)));
  const ctx: Ctx = {
    b: new PixelBuffer(32, 48),
    o,
    phase,
    by,
    skinR,
    sk,
    hr: shadeFill(makeRamp(o.hair)),
    hrAccent: shadeFill(makeRamp(o.accent)),
    jk,
    sleeve: o.jacketStyle === 1 ? sk : jk,
    sleeveDark: o.jacketStyle === 1 ? shadeFill(makeRamp(mix(o.skin, DEEP, 0.4))) : jkDark,
    pn: shadeFill(makeRamp(o.pants)),
    pnDark: shadeFill(makeRamp(mix(o.pants, DEEP, 0.4))),
    bt: shadeFill(RAMPS.metal),
    metal: shadeFill(RAMPS.metal),
  };
  if (dir === 'right') drawSide(ctx);
  else drawFront(ctx, dir === 'up');
  ctx.b.outline(RAMPS.dark);
  footShadow(ctx.b);
  return ctx.b;
}
