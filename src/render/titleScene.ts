import { Application, Container, Graphics, Text } from 'pixi.js';
import { PALETTE } from '../core/config';

export function createTitleScene(app: Application) {
  const container = new Container();
  const grid = new Graphics();
  const glow = new Text({
    text: 'NEOLUNA',
    style: { fontFamily: 'monospace', fontSize: 48, fontWeight: 'bold', fill: PALETTE.magenta },
  });
  const sub = new Text({
    text: 'PRESCILIFE  //  milestone 1',
    style: { fontFamily: 'monospace', fontSize: 14, fill: PALETTE.cyan },
  });
  glow.anchor.set(0.5);
  sub.anchor.set(0.5);
  container.addChild(grid, glow, sub);

  let t = 0;

  const layout = () => {
    const { width, height } = app.screen;
    grid.clear();
    for (let x = 0; x < width; x += 32) grid.moveTo(x, 0).lineTo(x, height);
    for (let y = 0; y < height; y += 32) grid.moveTo(0, y).lineTo(width, y);
    grid.stroke({ width: 1, color: PALETTE.indigo });
    glow.position.set(width / 2, height / 2 - 12);
    sub.position.set(width / 2, height / 2 + 28);
  };
  layout();

  const update = (dtMs: number) => {
    t += dtMs / 1000;
    glow.alpha = 0.8 + 0.2 * Math.sin(t * 3);
    glow.tint = Math.sin(t) > 0 ? PALETTE.white : 0xffffff;
  };

  return { container, update, layout };
}
