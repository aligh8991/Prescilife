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
