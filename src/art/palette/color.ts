export function mix(a: number, b: number, t: number): number {
  const k = Math.min(1, Math.max(0, t));
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** A packed 0xrrggbb colour as a CSS rgba() string, for canvas fills. */
export function rgba(rgb: number, alpha: number): string {
  const r = (rgb >> 16) & 255;
  const g = (rgb >> 8) & 255;
  const b = rgb & 255;
  return `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}
