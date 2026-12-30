# PROJECT: LOST WORLD

Atmospheric first-person survival-adventure prototype. The current playable slice is set in a remote night forest and is being expanded toward a larger abandoned-world exploration game.

## Run locally

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Create a production build with:

```bash
npm run build
npm run preview
```

The project is configured for relative asset paths and GitHub Pages deployment through GitHub Actions.

## Controls

- **WASD** — move
- **Mouse / touch swipe** — look around
- **Shift** — run
- **F** — toggle flashlight
- **E** — interact with signal posts
- **Esc** — pause / resume the session

Touch devices include a virtual movement stick, swipe look and action buttons. Progress is saved locally in the browser.

## Current playable slice

- Real-time first-person 3D scene rendered with Three.js.
- Procedural forest with tree geometry, layered bushes, ground cover and a winding trail.
- Instanced grass with a custom vertex shader for wind sway and proximity bending around the player.
- Procedural fern-like bushes that sway and react when the player approaches.
- Fog, moonlight, flashlight spotlight, shadow mapping and a changing rain cycle.
- Local save data for player position, flashlight charge and activated signal posts; Escape pauses and resumes the session.
- Ranger cabin, three signal posts and a simple exploration objective.
- Deer encounter with randomized appearances and flee behaviour.
- Basic desktop and touch controls.

## Development roadmap

1. Improve the forest materials, terrain variation, foliage density and performance.
2. Add a robust weather and time-of-day system.
3. Expand wildlife behaviours and ambient spatial audio.
4. Add searchable locations, keys, notes, inventory and usable equipment.
5. Build connected abandoned facilities, roads, tunnels and underground spaces.
6. Add persistent world-state saves, graphics settings and mobile quality presets.

## Honest scope

This is an early playable prototype, not a finished AAA production. The environment and animals currently use procedural prototype geometry. Full rigid-body physics, advanced character animation, physically based water, volumetric lighting, detailed authored assets and seamless world streaming remain future work. Features are added as working systems rather than being presented as completed when they are not.
