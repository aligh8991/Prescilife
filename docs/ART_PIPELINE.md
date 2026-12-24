# Art Pipeline

- `art/palette`: color mixing and shade ramps (dark to light).
- `art/primitives`: PixelBuffer (pixel-exact drawing), seeded RNG, Bayer-dither shading, neon bloom.
- `art/tiles`, `art/props`, `art/characters`: generators returning a PixelBuffer from a seed or options.
- `art/cache`: TextureCache bakes each buffer once into a nearest-neighbor texture.
- Rule: generators are pure (seed in, pixels out). Draw once, reuse sprites.
- `art/buildings/signPlan`: occupancy-grid planner that decides where every sign on a facade goes, so no two signs collide.
- `world/cityProps`: rule-based street furniture layout (kerb lamps, bins, benches, vending, parked cars) validated by a connectivity flood fill.
- `render/animated`: moving light on static sprites, marquee bulbs, beacons, sweep bars and fountain shimmer, updated per frame.
- Cars are side-profile sprites built from a raked body silhouette, a bubble canopy, LED light bars and glowing turbine rims.
