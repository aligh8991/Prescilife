# Art Pipeline

- `art/palette`: color mixing and shade ramps (dark to light).
- `art/primitives`: PixelBuffer (pixel-exact drawing), seeded RNG, Bayer-dither shading, neon bloom.
- `art/tiles`, `art/props`, `art/characters`: generators returning a PixelBuffer from a seed or options.
- `art/cache`: TextureCache bakes each buffer once into a nearest-neighbor texture.
- Rule: generators are pure (seed in, pixels out). Draw once, reuse sprites.
- `art/buildings/signPlan`: occupancy-grid planner that decides where every sign on a facade goes, so no two signs collide.
- `world/cityProps`: rule-based street furniture layout (kerb lamps, bins, benches flanking the fountain, vending, parked cars) validated by a connectivity flood fill.
- `render/animated`: moving light on static sprites, marquee bulbs, beacons, sweep bars and fountain shimmer, updated per frame.
- Cars are side-profile sprites built from a raked body silhouette, a bubble canopy, LED light bars and glowing turbine rims.
- `art/buildings/building` applies a district signature on top of its building kind: cool corporate north, neutral mid-town, warm entertainment south, each with about a third of windows lit. The sign halo is one pixel of the sign colour mixed toward the deep background, so letters stay crisp.
- `art/buildings/landmark`: the city spire, a tapering shell with lattice seams, lit vertical strips and holographic rings, drawn once and placed on the north corporate roof.
- `world/streetDecor.decorateLightSpill`: bakes the pool of light every lit ground floor throws onto the pavement, coloured by the building's own zone styled glow and clipped to the walkable ground in front of it.
- `world/reflections`: bakes wet street reflections into the ground canvas, a soft vertical streak under every street level light source plus damp patches on the tarmac.
- `art/primitives/ground`: the shared contact shadow. It seeds a dithered ellipse of dark ground colour that only fills empty pixels, so a prop draws its own shadow first and its body on top (https://www.slynyrd.com/blog/2019/9/18/pixelblog-21-top-down-objects, https://gridwright.store/blog/pixel-art-shadows-props-buildings).
- `art/primitives/lighting`: one light for the city. `topPlane` and `topDisc` draw a lit horizontal surface with a rim on the bright edge and a shadow line where it meets the front face, so every prop reads as a solid from above (https://www.slynyrd.com/blog/2019/9/18/pixelblog-21-top-down-objects).
- `world/streetDecor.decorateStreet` also bakes the kerb shadow and gutter along every road edge and scatters drain grates into it from a tile hash, so the street surface is built rather than painted and the details never shift between bakes.
- `world/streetDecor.decorateGrounding`: bakes a short ambient-occlusion gradient and a contact line at the foot of every facade, after the street dressing and before the reflections, so buildings are anchored to the ground (https://photoshopcafe.com/tutorials/games/game.htm).
