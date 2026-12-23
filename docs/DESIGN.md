# Prescilife Design Notes

## Decisions
- City: Neoluna, a vertical layered city (Skyline Terrace, Midway Plaza, Lowlight Quarter, The Drain).
- Palette: magenta and cyan neon over indigo and near-black.
- Stack: TypeScript, Vite, PixiJS 8. Everything drawn procedurally and baked to cached textures.
- Tile 32px; characters 32x48 to 32x64; multi-tile props.
- Display: mobile only, landscape only, fullscreen button. Portrait shows a rotate overlay; desktop shows a mobile-only notice (append ?desktop to the URL to bypass while developing). Append ?gallery to view the art gallery.
- Controls: joystick and tap-to-move (A* pathfinding), toggle in the settings panel (saved in localStorage).
- Saves: 2 slots in localStorage (name, appearance, home layout, clock, friendship). Title screen handles new/continue/delete.
- Characters: 4 directions x 5 frames (idle + 4 walk), layered and parametric.
- Home: 12x9 room, furniture catalog, recolorable, movable, floor style and tints. Doors link apartment and street.
- Time: 1 real second = 2 game minutes (a day is 12 real minutes). Clock persists in the save.
- NPCs: Kira (noodles), Rook (fixer), Doc Mox (ripperdoc), Juno (courier, patrols), Vex (hacker kid). Data-driven schedules and dialogue in src/data/npcs.ts. First talk of each day gives +1 friendship; some choices give more.
- Camera: integer device-pixel scale, clamped to map bounds.
- Original setting with Cyberpunk-style vibe; no copied names.

## Milestones
1 Scaffold (done) | 2 Art foundation (done) | 3 World and movement (done) | 4 Home and creator (done) | 5 Street and NPCs (this) | 6 Gameplay | 7 Polish

## Later (user requests)
- Street buildings are one repeating tile: add many building styles, storefronts, windows, rooftops and more street tile variety.
- Interior room walls: more variety (styles, wallpapers, windows).
- Furniture and props in a 2.5D look, livelier and more detailed; animated lights, steam, screens.
- Overall graphics need to feel lively (animation, lighting, weather, day/night).
- Decorate bar: reorganize the UI (tabs or categories instead of one long row).
- More customization: body types, faces, outfits, cyberware, house layouts.

## Conventions
One folder, one responsibility. Scenes get a GameContext and navigate through ctx.nav. Content lives in data files.
