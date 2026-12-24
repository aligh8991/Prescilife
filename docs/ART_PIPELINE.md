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
- `art/buildings/building` applies a district signature on top of its building kind: cool corporate north, neutral mid-town, warm entertainment south, each with about a third of windows lit. The sign halo is one pixel of the sign colour mixed toward the deep background, so letters stay crisp.
- `art/buildings/landmark`: the city spire, a tapering shell with lattice seams, lit vertical strips and holographic rings, drawn once and placed on the north corporate roof.
- `world/reflections`: bakes wet street reflections into the ground canvas, a soft vertical streak under every street level light source plus damp patches on the tarmac.
- `art/tiles/street`: the walkable pavement stays deliberately low contrast, so signs and lamp pools carry the scene.
