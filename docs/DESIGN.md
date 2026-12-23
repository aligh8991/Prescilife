# Prescilife Design Notes

## Decisions
- City: Neoluna, a vertical layered city (Skyline Terrace, Midway Plaza, Lowlight Quarter, The Drain).
- Palette: magenta and cyan neon over indigo and near-black.
- Stack: TypeScript, Vite, PixiJS 8. Everything drawn procedurally and baked to cached textures.
- Tile 32px; characters 32x48 to 32x64; multi-tile props.
- Controls: joystick and tap-to-move, toggle in settings. 2 save slots. SFX first, music later.
- Original setting with Cyberpunk-style vibe; no copied names.

## Vertical slice (Midway Plaza)
Creator, customizable apartment, one street, ~5 NPCs, one hacking mini-game, two gig types, one combat encounter, day/night, saves, settings.

## Milestones
1 Scaffold | 2 Art foundation | 3 World and movement | 4 Home and creator | 5 Street and NPCs | 6 Gameplay | 7 Polish

## Conventions
One folder, one responsibility. Systems communicate through an event bus and typed interfaces. Content lives in data files.
