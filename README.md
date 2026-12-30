# PROJECT: LOST WORLD

PC-exclusive first-person survival-adventure prototype. The current playable slice is set in a remote night forest and is being expanded toward a larger abandoned-world exploration game with an ambitious AAA visual target.

## Run locally

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Create a production build with:

```bash
npm run test
npm run build
npm run preview
```

The project is configured for relative asset paths and GitHub Pages deployment through GitHub Actions.

## PC controls

- **WASD** — move
- **Mouse** — look around
- **Shift** — run
- **Space** — jump
- **Tab** — inventory
- **F** — toggle flashlight
- **E** — interact with signal posts
- **Esc** — pause / resume the session

Progress is saved locally in the browser. Mobile UI and touch-specific rendering paths have been removed so the prototype can focus on PC image quality.

## Current playable slice

- Real-time first-person 3D scene rendered with Three.js.
- Procedural forest with tree geometry, layered bushes, ground cover and a winding trail.
- Instanced grass with a custom vertex shader for wind sway and proximity bending around the player.
- Procedural fern-like bushes that sway and react when the player approaches.
- Fog, moonlight with player-following shadow frustum, a volumetric flashlight beam with drifting dust, image-based night-sky lighting, MSAA HDR post-processing (SSAO + bloom + film grain) and a changing rain cycle that makes the ground wet and reflective.
- First-person body: your torso, arms, hands, legs and boots are always there — look down to see yourself. It breathes at idle, swings arms/legs with your stride (with head-bob, sprint FOV kick and strafe lean), crouches with Ctrl, holds the flashlight in your right hand, and casts a real shadow.
- Local save data for player position, flashlight charge, health, hunger, quest progress and activated signal posts; Escape pauses and resumes the session.
- Survival loop with health and hunger meters, a backpack-style inventory panel, resource counts, and berries that restore hunger/health.
- First multi-step side quest, **Potato Dossier**: inspect a stolen-potato sack, find three fox tracks, encounter an animated fox, and recover a strange glowing token.
- Ranger cabin, three signal posts and a simple exploration objective.
- Fully reworked deer and wolf built as continuous sculpted loft meshes swept along spine curves (no stacked primitives): one-piece torso/neck/head surfaces with muscle bulges in the cross-sections, vertex-colour coats (dark saddle, pale belly, white tail underside), layered fur-shells for a fluffy silhouette, iris/pupil eyes with eyelids, lofted ears that twitch, movable jaws (the wolf shows lofted teeth and tongue when it growls or bolts), cloven hooves, clawed paws, a flagging white deer tail, and diagonal-trot / gallop gaits with body bob. The deer lowers its whole neck to graze.
- Seven streamed house styles — log cabin, stone cottage, metal field hut, timber lodge, abandoned ruin (boarded windows, fallen beam, moss), hunting lodge (antler mount, porch roof, firewood, lantern) and farmhouse (lean-to, barrels, fenced yard) — each with its own size, roof pitch, wall/roof materials, transparent glass panes and furnished interior. Vegetation, rocks and loot are kept out of every footprint, porch and foundation by explicit margin checks during generation (including the starting ranger cabin).
- Rivers with natural bends and variable width, a seven-point cross-section that blends into sandy/silt banks, transparent reflective flowing water, shore stones, reeds and width-spanning footbridges; plus seven carved lakes with terrain-hugging water sheets.
- Mixed forest types per region (pine, birch with pale bark, broadleaf), forest clearings, rock outcrop clusters with colliders, moss carpets, denser ferns, and grass that bends away from — and trails behind — the moving player.
- Performance: chunked/instanced vegetation with frustum and distance culling, streamed tiles that unload beyond the visibility radius, and a player-following shadow frustum keep the high-quality look affordable.
- Swept player collision against the cabin, tree trunks and stumps, with regression tests for wall clipping, corner sliding, high-speed tunnelling and invalid spawn positions.

## Field operations menu

The main menu now includes a 3D field-operative preview and six selectable operations:

- Night Shift — restore three signal beacons and return to the ranger cabin.
- Potato Dossier — inspect the stolen-potato sack, follow fox tracks and recover the token.
- Emergency Supplies — inspect three scattered supply crates.
- Missing Ranger — inspect a backpack, field journal and last radio point.
- Old Crossing — investigate three clues around the river crossing.
- Sector Survey — visit four survey markers across the forest.

Operation selection and objective progress are stored in the local browser save.

## Engineering direction

The current Three.js build remains a prototype and a reference for the gameplay loop. The long-term PC target is Unreal Engine 5. See [the AAA technical blueprint](docs/AAA_TECHNICAL_BLUEPRINT.md) for the engine evaluation, visual targets, world systems, performance strategy and staged vertical-slice plan.

## Honest scope

This is an early playable prototype, not a finished AAA production. The environment, animals and houses currently use detailed procedural geometry (not scanned or motion-captured assets) with physically based materials, even though the lighting, shadows and post-processing now aim at a photoreal night-forest look. The co-op preview in the corner links tabs of the same browser only — it is not internet multiplayer. Full rigid-body physics, advanced character animation, physically based water, volumetric lighting, detailed authored assets, seamless world streaming and multiplayer remain future work. Features are added as working systems rather than being presented as completed when they are not.
