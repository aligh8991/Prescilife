import { PALETTE } from '../core/config';
import type { CharacterOpts } from '../art/characters/character';

export const SKIN_OPTIONS: number[] = [0xf1c9a5, 0xd9a47c, 0xb67a56, 0x8a553a, 0x5e3a28, 0xe8d8f0];
export const HAIR_OPTIONS: number[] = [0x1b1030, 0x4a2a1a, 0xe8e0c8, 0xffe45e, PALETTE.magenta, PALETTE.cyan, 0x9b5cff, 0xff6a3d];
export const CLOTH_OPTIONS: number[] = [0x2a2f5a, 0x5a1f4f, 0x1f4a55, 0x3a3a3f, 0x6a2a2a, 0x1b1030, 0xd8d4ee, 0x2f6a3a];
export const ACCENT_OPTIONS: number[] = [PALETTE.magenta, PALETTE.cyan, 0xffe45e, 0x9b5cff, 0xff6a3d, 0x3dff9a];

export const DEFAULT_APPEARANCE: CharacterOpts = {
  skin: SKIN_OPTIONS[1]!,
  hair: HAIR_OPTIONS[0]!,
  jacket: CLOTH_OPTIONS[0]!,
  pants: CLOTH_OPTIONS[1]!,
  accent: PALETTE.magenta,
  cyberEye: true,
  cyberArm: false,
  hairStyle: 0,
  jacketStyle: 0,
};
