# PROJECT: LOST WORLD — clean foundation

A PC-first third-person forest survival adventure built with Three.js and Vite. This rebuild replaces the previous prototype runtime instead of layering more patches onto it.

## Run locally

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Build and verify:

```bash
npm test
node scripts/check-project.mjs
npm run build
```

## Controls

- WASD — move
- Mouse — orbit / look
- Shift — run
- Ctrl — crouch
- Space — jump
- F — hand flashlight
- E — interact
- V — switch camera distance
- Tab — backpack and crafting
- J — field journal
- M — sector map
- Esc — pause

## New foundation

- Full-body animated human using the Soldier GLB from the Three.js examples (MIT), with an articulated fallback if the external model cannot load.
- Third-person follow camera and camera-relative movement.
- Hand-mounted flashlight with a shadow-casting SpotLight, visible beam, dust and rechargeable battery.
- Rebuilt procedural forest: sculpted terrain, instanced trees, foliage, rocks, grass, flowing river, cabin and rain.
- Day/night cycle, rain, wind ambience, cold exposure, hunger, stamina and health.
- Exploration: discover landmarks, search supply crates, collect resources and restore three signal beacons.
- Crafting: medical kits, campfires and tents.
- Save/load, field journal, map and compact HUD.

The game loads the official Three.js Soldier GLB, which includes Idle, Walk and Run clips. If the model cannot load, the game uses its included articulated fallback character.
