# Art Pipeline

- `art/palette`: color mixing and shade ramps (dark to light).
- `art/primitives`: PixelBuffer (pixel-exact drawing), seeded RNG, Bayer-dither shading, neon bloom.
- `art/tiles`, `art/props`, `art/characters`: generators returning a PixelBuffer from a seed or options.
- `art/cache`: TextureCache bakes each buffer once into a nearest-neighbor texture.
- Rule: generators are pure (seed in, pixels out). Draw once, reuse sprites.
