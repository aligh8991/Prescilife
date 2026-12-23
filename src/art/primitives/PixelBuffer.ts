export type Fill = number | ((x: number, y: number, nx: number, ny: number) => number);

const resolve = (f: Fill, x: number, y: number, nx: number, ny: number): number =>
  typeof f === 'number' ? f : f(x, y, nx, ny);

export class PixelBuffer {
  readonly data: Uint32Array;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.data = new Uint32Array(width * height);
  }

  private static pack(rgb: number): number {
    const r = (rgb >> 16) & 255;
    const g = (rgb >> 8) & 255;
    const b = rgb & 255;
    return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  set(x: number, y: number, rgb: number): void {
    const px = Math.floor(x);
    const py = Math.floor(y);
    if (!this.inBounds(px, py)) return;
    this.data[py * this.width + px] = PixelBuffer.pack(rgb);
  }

  get(x: number, y: number): number | null {
    if (!this.inBounds(x, y)) return null;
    const v = this.data[y * this.width + x]!;
    if (v === 0) return null;
    return ((v & 255) << 16) | (((v >> 8) & 255) << 8) | ((v >> 16) & 255);
  }

  rect(x: number, y: number, w: number, h: number, fill: Fill): this {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const nx = w > 1 ? (i / (w - 1)) * 2 - 1 : 0;
        const ny = h > 1 ? (j / (h - 1)) * 2 - 1 : 0;
        this.set(x + i, y + j, resolve(fill, x + i, y + j, nx, ny));
      }
    }
    return this;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, fill: Fill): this {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) this.set(x, y, resolve(fill, x, y, nx, ny));
      }
    }
    return this;
  }

  line(x0: number, y0: number, x1: number, y1: number, rgb: number): this {
    let x = x0;
    let y = y0;
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x, y, rgb);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
    return this;
  }

  outline(rgb: number): this {
    const src = this.data.slice();
    const solid = (x: number, y: number) => this.inBounds(x, y) && src[y * this.width + x] !== 0;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (src[y * this.width + x] !== 0) continue;
        if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) this.set(x, y, rgb);
      }
    }
    return this;
  }

  toCanvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.width;
    canvas.height = this.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    const bytes = new Uint8ClampedArray(this.data.buffer.slice(0) as ArrayBuffer);
    ctx.putImageData(new ImageData(bytes, this.width, this.height), 0, 0);
    return canvas;
  }
}
