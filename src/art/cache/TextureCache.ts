import { Texture } from 'pixi.js';
import type { PixelBuffer } from '../primitives/PixelBuffer';

export class TextureCache {
  private map = new Map<string, Texture>();

  get(key: string, make: () => PixelBuffer): Texture {
    return this.getFromCanvas(key, () => make().toCanvas());
  }

  getFromCanvas(key: string, make: () => HTMLCanvasElement): Texture {
    let tex = this.map.get(key);
    if (!tex) {
      tex = Texture.from(make());
      tex.source.scaleMode = 'nearest';
      this.map.set(key, tex);
    }
    return tex;
  }

  clear(): void {
    for (const tex of this.map.values()) tex.destroy(true);
    this.map.clear();
  }
}
