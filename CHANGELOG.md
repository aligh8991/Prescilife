# Changelog

## 0.10.3 - Graphics B3d: kerbs, gutters and grates
- The road now dips into shadow where it meets the kerb, so the pavement reads as raised rather than as another colour of floor, and a softer second step lets the shadow bleed into the tarmac instead of stopping at a line (https://www.slynyrd.com/blog/2019/9/18/pixelblog-21-top-down-objects).
- Drain grates are set into the gutter at a steady interval along every kerb, dark recesses with two bright slats, which is the small detail that makes a street look built to drain rather than painted flat (https://gridwright.store/blog/cyberpunk-city-map-top-down-pixel-art).
- Grate placement is hashed off the tile, so it is stable between bakes and never clusters.
- The baked ground cache moved to v8 for the new street pass.

## 0.10.2 - Graphics B3c: shop light and plaza benches
- Every lit ground floor now throws a pool of its own light onto the pavement in front of it, brightest at the glass and fading into the street, coloured by the same zone styled glow the shopfront glazing is painted with (https://gridwright.store/blog/cyberpunk-city-map-top-down-pixel-art). The pool fades out at the ends of the facade and is clipped to walkable ground, so it never ends in a hard rectangle or bleeds onto the road.
- The plaza is seated with benches instead of loose chairs. Pairs of benches flank the fountain and the rest of the square keeps its open middle, which reads far better from above than a scatter of single tiles (https://www.nyc.gov/assets/planning/downloads/pdf/our-work/plans/citywide/privately-owned-public-spaces/popd_rules.pdf). The chair is gone from the art and the prop set.
- The shared `rgba` canvas helper moved out of the reflections module into the palette, so every ground pass converts colours the same way.

## 0.10.1 - Graphics B3b: lit top faces
- Props now have a top: benches, crates, the vending machine, the bin, the planters and every piece of furniture carry a lit horizontal surface with a one pixel rim on the bright edge and a shadow line where it folds into the front face, so the eye reads volume from above instead of a flat cutout (https://www.slynyrd.com/blog/2019/9/18/pixelblog-21-top-down-objects).
- The bin got a round cap instead of a rectangular lid, which is the shape you actually see looking down at a cylinder.
- One lighting convention for the whole city lives in `art/primitives/lighting`, so indoor furniture and street props can never drift apart in how surfaces catch light.
- The bench is drawn in explicit colour bands with a slatted seat, replacing the dithered fill that read as noise at that size.

## 0.10.0 - Graphics B3a: grounded props
- Every street prop now sits on a soft contact shadow that fades out at the edges, cast from one consistent light direction, so benches, bins, crates, planters, lamps, the vending machine, the noodle stand and the fountain stop looking pasted onto the pavement (https://www.slynyrd.com/blog/2019/9/18/pixelblog-21-top-down-objects).
- Buildings meet the ground: a short ambient-occlusion band and a contact line sit at the foot of every facade, which anchors the city instead of letting walls float on the tarmac (https://www.flooringclarity.com/tile-set-design-2d-games/).
- The shadow helper is shared, so furniture indoors and props outdoors use the same code path and the same shadow colour.
- Wet reflections now fade at their sides instead of ending in a hard rectangle, so the neon smears read as light on water rather than painted bars.

## 0.9.3 - Wet streets and districts
- Wet asphalt: street level signs, lamps, vending machines and the noodle stand now smear soft vertical reflections down onto the pavement and road, and the tarmac carries broad damp patches, so the neon reads twice.
- One landmark: a lattice broadcast spire with holographic rings rises out of the north corporate block, giving every street a fixed point to navigate by.
- Contrast discipline: the walkable pavement is calmer, with softer joints and far less speckle, so signage and lamp pools carry the contrast instead of the ground competing with them.
- Sign legibility: every neon board gets a one pixel halo in a darker shade of its own hue, which keeps the bright letters crisp against the wall.
- District signatures: the corporate north runs cool and blue, mid-town stays neutral and the entertainment south runs warm, with roughly a third of windows lit rather than most of them.
- Plaza edges: planters and benches line the rim of the central square with gaps between them, and the middle stays open around the fountain.

## 0.9.2 - Map polish
- Street furniture can no longer pinch a walkway: a prop is rejected if it would leave any tile with less than two tiles of clearance, so the character never squeezes or snags between props.
- Every building's entrance now has a clear apron in front of it, including the shops whose doors are decorative, so nothing stands in a doorway.
- The plaza is furnished with twelve chairs arranged in a ring around the fountain, the way a public square seats people around its centrepiece.
- Player collision is a little wider so the character stops at the edge of a prop instead of sinking into it.

## 0.9.1 - City dressing
- Signs are laid out by an occupancy-grid planner: a fascia board over every shopfront, blade signs on the edges, one rooftop board, ads on a floor grid and plaques in even rows. Signs can no longer overlap.
- Moving animation: chasing marquee bulbs along every shop fascia, blinking rooftop beacons, a travelling sweep bar on High quality and a shimmering fountain.
- Overhead cables are now routed between facing buildings, so no wire hangs over the street unattached.
- Street furniture follows city planning rules: lamps evenly spaced and staggered on opposite kerbs, bins beside lamps, benches against walls, vending and crates at shopfronts, cars parked in the kerb lane. Every placement is checked against a walkable-path flood fill.
- Parked cars are low wedge-shaped cyberpunk coupes with bubble canopies, LED light bars, glowing turbine rims and neon sill strips.
- Interior side walls are a single continuous surface from the back wall to the floor, so the neon skirting no longer repeats in horizontal bands.

## 0.9.0 - Graphics B2
- Day and night: the city is tinted by the game clock (warm dusk, blue night) with neon glow growing as it gets dark.
- Glow pools under street lamps, neon signs, rooftop signs, shop windows, corp lobbies, vending machines, the fountain and car underglow.
- Animated light: pulsing signs, flickering arcade screens and blade signs; hologram ring pulse on corp towers.
- Steam rising from noodle stands and noodle bars (High quality).
- New Graphics setting (Low / Medium / High) controlling how many lights, flicker and steam are drawn.

## 0.8.2 - Walls and clutter
- Apartment walls are drawn as large two-tile pieces, each with its own details, instead of one tile repeating.
- Removed the round puddle, grate and glow decals from streets and sidewalks and all manhole covers; thinned out trash, crates, vending machines and parked cars.

## 0.8.1 - Graphics B1b
- Four wall styles, city windows, character detail and shadows.

## 0.8.0 - Graphics B1a
- Camera zoom button; chunky 2.5D furniture.

## 0.7.2 - Layout fixes
- Closer camera, whole plaza block, two-rank south blocks, Juno on the sidewalk.

## 0.7.1 - Manhattan blocks
- Ordered grid with filled blocks, zones and plaza.

## 0.6.0 - Graphics A to A2c
- 80x52 Midway, building generator, glass towers, signage and facades.

## 0.5.0 - Milestone 5
- Day clock, five NPCs with schedules and dialogue.

## 0.4.0 - Milestone 4
- Walk cycle, title and saves, character creator, apartment decorating.

## 0.3.0 - Milestone 3
- World, player, camera, controls, settings.

## 0.2.0 - Milestone 2
- Art foundation, landscape guard, fullscreen, gallery.

## 0.1.0 - Milestone 1
- Scaffold and Pages deploy.
