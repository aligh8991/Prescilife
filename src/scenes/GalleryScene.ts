import { Container, Sprite, Text, type Application, type Texture } from 'pixi.js';
import { PALETTE } from '../core/config';
import type { Scene } from '../core/Scene';
import type { TextureCache } from '../art/cache/TextureCache';
import type { PixelBuffer } from '../art/primitives/PixelBuffer';
import { drawAsphalt, drawPavement, drawWallPanel } from '../art/tiles/tiles';
import { drawNeonSign, drawVendingMachine } from '../art/props/props';
import { drawCharacter, randomCharacter } from '../art/characters/character';

export function createGalleryScene(app: Application, cache: TextureCache): Scene {
  const container = new Container();
  container.eventMode = 'static';
  container.hitArea = app.screen;
  let seed = 1;

  const tex = (key: string, make: () => PixelBuffer): Texture => cache.get(`${key}:${seed}`, make);

  const build = () => {
    for (const child of container.removeChildren()) child.destroy();
    const s = Math.max(2, Math.floor(app.screen.height / 200));
    const m = 12;

    const label = (text: string, x: number, y: number) => {
      const t = new Text({ text, style: { fontFamily: 'monospace', fontSize: 11, fill: PALETTE.cyan } });
      t.position.set(x, y);
      container.addChild(t);
    };
    const sprite = (texture: Texture, x: number, y: number) => {
      const sp = new Sprite(texture);
      sp.scale.set(s);
      sp.position.set(x, y);
      container.addChild(sp);
    };

    label(`PRESCILIFE ART GALLERY  |  tap to reroll  |  seed ${seed}`, m, 8);

    let x = m;
    const y = 30;
    const tiles: Array<[string, (n: number) => PixelBuffer]> = [
      ['asphalt', drawAsphalt],
      ['pavement', drawPavement],
      ['wall', drawWallPanel],
    ];
    for (const [name, fn] of tiles) {
      const t = tex(name, () => fn(seed));
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) sprite(t, x + i * 32 * s, y + j * 32 * s);
      label(name, x, y + 64 * s + 2);
      x += 64 * s + m;
    }
    sprite(tex('vending', () => drawVendingMachine(seed)), x, y);
    label('vending', x, y + 64 * s + 2);
    x += 32 * s + m;
    sprite(tex('sign', () => drawNeonSign(seed)), x, y);
    label('sign', x, y + 64 * s + 2);

    const y2 = y + 64 * s + 24;
    for (let i = 0; i < 6; i++) {
      const n = seed * 10 + i;
      sprite(tex(`char${i}`, () => drawCharacter(randomCharacter(n))), m + i * (32 * s + m), y2);
    }
    label('characters 32x48 (layered, procedural)', m, y2 + 48 * s + 2);
  };

  container.on('pointertap', () => {
    seed++;
    build();
  });
  build();

  return { container, update() {}, layout: build };
}
