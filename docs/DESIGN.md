# Prescilife Design Notes

## Decisions
- City: Neoluna, a vertical layered city (Skyline Terrace, Midway Plaza, Lowlight Quarter, The Drain).
- Palette: magenta and cyan neon over indigo and near-black.
- Stack: TypeScript, Vite, PixiJS 8. Everything drawn procedurally and baked to cached textures.
- Tile 32px; characters 32x48 to 32x64; multi-tile props.
- Display: mobile only, landscape only, fullscreen button. Portrait shows a rotate overlay; desktop shows a mobile-only notice (append ?desktop to the URL to bypass while developing). Append ?gallery to view the art gallery.
- Controls: joystick and tap-to-move (A* pathfinding), toggle in the settings panel (saved in localStorage).
- Saves: 2 slots in localStorage (name, appearance, home layout). Title screen handles new/continue/delete.
- Characters: 4 directions x 5 frames (idle + 4 walk), layered and parametric (hair, skin, jacket style, pants, accent, cyber eye/arm).
- Home: 12x9 room, furniture catalog (bed, desk, couch, lamp, plant, fridge, rug, poster), recolorable, movable, floor style and tints. Door leads to the Midway street; the street has a matching door.
- Camera: integer device-pixel scale, clamped to map bounds.
- Original setting with Cyberpunk-style vibe; no copied names.

## Milestones
1 Scaffold (done) | 2 Art foundation (done) | 3 World and movement (done) | 4 Home and creator (this) | 5 Street and NPCs | 6 Gameplay | 7 Polish

## Later
- Much more tile and prop variety (street and interiors).
- More customization: body types, faces, outfits, cyberware, house layouts.

## Conventions
One folder, one responsibility. Scenes get a GameContext and navigate through ctx.nav. Content lives in data files.
