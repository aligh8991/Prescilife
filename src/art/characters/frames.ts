import type { Texture } from 'pixi.js';
import type { TextureCache } from '../cache/TextureCache';
import { drawCharacter, type CharacterOpts, type Dir } from './character';

export type CharacterTextures = (dir: Dir, frame: number) => Texture;

export function characterTextures(cache: TextureCache, opts: CharacterOpts): CharacterTextures {
  const prefix = `char:${JSON.stringify(opts)}`;
  return (dir, frame) => cache.get(`${prefix}:${dir}:${frame}`, () => drawCharacter(opts, dir, frame));
}
