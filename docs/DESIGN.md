# Prescilife Design Notes

## Decisions
- City: Neoluna, a vertical layered city (Skyline Terrace, Midway Plaza, Lowlight Quarter, The Drain).
- Palette: magenta and cyan neon over indigo and near-black.
- Stack: TypeScript, Vite, PixiJS 8. Everything drawn procedurally and baked to cached textures.
- Tile 32px; characters 32x48 to 32x64; multi-tile props.
- Display: mobile only, landscape only, fullscreen button. Portrait shows a rotate overlay; desktop shows a mobile-only notice (append ?desktop to the URL to bypass while developing). Append ?gallery to view the art gallery.
- Controls: joystick and tap-to-move (A* pathfinding), toggle in the settings panel (saved in localStorage). 2 save slots planned. SFX first, music later.
- Camera: integer device-pixel scale, about 10 tiles visible vertically, clamped to map bounds.
- Original setting with Cyberpunk-style vibe; no copied names.

## Vertical slice (Midway Plaza)
Creator, customizable apartment, one street, ~5 NPCs, one hacking mini-game, two gig types, one combat encounter, day/night, saves, settings.

## Milestones
1 Scaffold (done) | 2 Art foundation (done) | 3 World and movement (this) | 4 Home and creator | 5 Street and NPCs | 6 Gameplay | 7 Polish

## Conventions
One folder, one responsibility. Systems communicate through an event bus and typed interfaces. Content lives in data files.
