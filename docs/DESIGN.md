# Prescilife Design Notes

## Decisions
- City: Neoluna, a vertical layered city (Skyline Terrace, Midway Plaza, Lowlight Quarter, The Drain).
- Palette: magenta and cyan neon over indigo and near-black.
- Stack: TypeScript, Vite, PixiJS 8. Everything drawn procedurally and baked to cached textures.
- Tile 32px; characters 32x48 to 32x64; multi-tile props.
- Display: mobile only, landscape only, fullscreen button. Portrait shows a rotate overlay; desktop shows a mobile-only notice (append ?desktop to the URL to bypass while developing). Append ?gallery to view the art gallery.
- Controls: joystick and tap-to-move (A* pathfinding), toggle in the settings panel (saved in localStorage).
- Saves: 2 slots in localStorage (name, appearance, home layout, clock, friendship).
- Characters: 4 directions x 5 frames (idle + 4 walk), layered and parametric.
- Home: 12x9 room, furniture catalog, recolorable, movable, floor style and tints. Decorate bar has Furniture / Decor / Room tabs.
- Time: 1 real second = 2 game minutes (a day is 12 real minutes).
- NPCs: Kira (noodles), Rook (fixer), Doc Mox (ripperdoc), Juno (courier, patrols), Vex (hacker kid). Data in src/data/npcs.ts.
- Camera: integer device-pixel scale, clamped to map bounds.
- Original setting with Cyberpunk-style vibe; no copied names.

## Midway map (80x52)
Bands of buildings (north corp edge, middle residential/shops, south noodle and pawn strip) separated by a main avenue, two cross streets, and three vertical roads. A central plaza holds the noodle stand, benches, vending machines and a neon fountain. Locked gates at the north (Skyline) and south (Lowlight) ends of the main road. Procedural buildings: noodle bar, clinic, arcade, pawn shop, store, hotel, apartment, residential tower, corp tower.

## City dressing rules
Street furniture is placed from rules rather than scattered at random, following the same logic real cities use.
- Lamps sit on the kerb, roughly 8 tiles apart, staggered on opposite sides of the street so the pools of light interleave (https://www.sandiego.gov/sites/default/files/street_lighting_urban_rural_parkway_configurations.pdf).
- Bins go beside lamp columns and near entrances, benches back onto walls and face the walkway, and vending or crates hug the shopfronts (https://www.hamilton.ca/sites/default/files/2022-11/pedpolicies-street-furniture-guidelines.pdf, https://www.srcity.org/DocumentCenter/View/3070/Design-Guidelines-26-Street-Furnishings-Palette-PDF).
- Furniture lines up along the kerb in an ordered fashion instead of drifting into the middle of the sidewalk (https://www.nelincs.gov.uk/assets/uploads/2020/10/Design-NEL-places-and-spaces-renaissance-pages-200-to-205.pdf).
- A clear walking path is kept through every sidewalk, door and NPC route (https://www.nycstreetdesign.info/sites/default/files/2020-03/Furniture_SDM_v3_2020_1.pdf); `src/world/cityProps.ts` enforces this with a flood fill after each candidate placement.
- Signs are planned on an occupancy grid (`src/art/buildings/signPlan.ts`) so fascia boards, blade signs, rooftop boards, ads and plaques never overlap.
- No prop may pinch a walkway. `layoutCityProps` measures the clearance of every tile near a candidate and rejects any placement that would leave a stretch you can only squeeze through, which is what made the character snag on props.
- Every building entrance gets a clear apron, two tiles deep and one tile wider than the door, whether or not the door itself is a walkable tile.
- Benches, not loose chairs, seat the plaza: a bench is the thing that reads as a seat from above, and pairs of them flank the fountain because people gather around a focal point rather than in the middle of a square (https://www.nyc.gov/assets/planning/downloads/pdf/our-work/plans/citywide/privately-owned-public-spaces/popd_rules.pdf, https://www.urbanbenches.com/knowledge/7777.html); the centre of the square stays open (https://fertikon.com/en/blog/public-square-design-furniture-shade/).
- The square is furnished along its rim with planters and benches spaced with gaps, never across a corner, so the open middle stays open (https://www.nyc.gov/assets/planning/downloads/pdf/our-work/plans/citywide/privately-owned-public-spaces/popd_rules.pdf, https://fertikon.com/en/blog/public-square-design-furniture-shade/).

## Wet streets and landmarks
Night streets read as wet, and the wetness is what doubles the neon (https://www.kiyoarts.com/blogs/news/why-cyberpunk-streets-are-always-wet).
- `src/world/reflections.ts` bakes a soft vertical streak under every street level sign, lamp, vending machine and the noodle stand, clipped to walkable ground, plus broad damp patches on the tarmac (https://github.com/Cl0ud-99/neon-district). It runs once, in the ground bake.
- Only signage on the lower floors spills onto the street; roof boards stay in the sky where they belong.
- The city has one landmark, a lattice spire with holographic rings over the north corporate block, so any street has a fixed reference point (https://book.leveldesignbook.com/process/blockout/massing/composition, https://gamedesign.gg/articles/guiding-the-player/).
- Contrast belongs to the signage, not the pavement: the walkable layer stays low contrast so signs and lamp pools stand out (https://todayforai.com/en/items/art-b6ceb5a6-a38, https://haowenji.com/articles/x-2134280206915715072).
- A sign is bright letters on a dark board with a one pixel halo in a darker shade of the same hue (https://gridwright.store/blog/cyberpunk-city-map-top-down-pixel-art).
- Districts have distinct signatures: the corporate north is cool and tall, mid-town neutral, the entertainment south warm and low, with about a third of windows lit rather than most (https://sunstrikestudios.com/en/blog/isometric-city-builder-art/).

## Kerbs, gutters and grates (B3)
- A pavement has to be higher than the road, and from directly above the only way to say so is shadow. The road darkens where it meets the kerb and the shadow steps down into the tarmac, so the kerb line reads as an edge with height (https://www.slynyrd.com/blog/2019/9/18/pixelblog-21-top-down-objects).
- The gutter is where everything the street sheds ends up, so drain grates sit in it at a regular interval rather than scattered: a dark recess with a couple of bright slats, no bigger than a hand span at this scale (https://gridwright.store/blog/cyberpunk-city-map-top-down-pixel-art).
- Detail at this level is deliberately quiet. It should be found by looking, not compete with the neon.

## Shop light on the pavement (B3)
- A lit ground floor throws a pool of its own light onto the pavement in front of it, brightest at the glass and fading into the street, which is what makes a night street read as inhabited rather than painted on (https://gridwright.store/blog/cyberpunk-city-map-top-down-pixel-art).
- The pool takes its colour from the same zone styled glow the shopfront glazing is painted with, so the light on the ground always matches the window it came from.
- It fades out at the ends of the facade and is clipped to walkable ground, so it never stops in a hard rectangle or bleeds onto the road (https://www.kiyoarts.com/blogs/news/why-cyberpunk-streets-are-always-wet).

## Grounding and depth (B3)
- Nothing floats. Every prop draws a contact shadow in a darker shade of the ground it stands on, offset the same way for the whole city, and every facade gets a thin occlusion band where it meets the pavement (https://www.slynyrd.com/blog/2019/9/18/pixelblog-21-top-down-objects, https://www.flooringclarity.com/tile-set-design-2d-games/).
- Shadows stay soft and low contrast: they anchor the object, they are not the subject. Bright neon is what the eye should catch (https://gridwright.store/blog/pixel-art-shadows-props-buildings).
- Every prop with a horizontal surface shows it: the top plane is the brightest area it owns, edged by a one pixel rim, and the front face stays a shade down so the two never merge (https://www.slynyrd.com/blog/2019/9/18/pixelblog-21-top-down-objects).
- The shadow is part of the prop's own buffer, not a separate layer, so it costs nothing per frame and can never drift out of alignment (https://grasp.study/courses/00f871d7-6510-48a6-920d-5981f92f7e1d/modules/a175d26e-0e6e-4ff0-9570-df20038085ce/lessons/da1e5ecc-6bce-460b-aab3-3c744b667936).

## Milestones
1-5 done | Graphics A: city (this) | Graphics B: 2.5D props, interiors, character shading, lighting, effects | 6 Gameplay | 7 Polish

## Graphics B (next)
- Chunky 2.5D furniture and props with top faces, ground shadows, rim light.
- Interior walls: concrete, neon-trim, wallpaper, brick, wood panel, cyber-grid; window with animated city view.
- Character shading, better faces and clothes, soft shadows.
- Lighting layer: lamp and sign glow pools, day/night tint, animated neon, steam, screens. Quality settings Low/Medium/High.
- Weather (rain) later.

## Later
- Background crowd NPCs.
- More customization: body types, faces, outfits, cyberware, house layouts.

## Conventions
One folder, one responsibility. Scenes get a GameContext and navigate through ctx.nav. Content lives in data files.
